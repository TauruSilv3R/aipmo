const crypto = require("crypto")
const { config } = require("./config")

const microsoftScopes = ["openid", "profile", "email", "offline_access", "User.Read", "Files.ReadWrite.All", "Sites.ReadWrite.All"]
const googleScopes = ["openid", "email", "profile", "https://www.googleapis.com/auth/drive"]

function randomState() {
  return crypto.randomBytes(24).toString("hex")
}

async function tokenRequest(url, params) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error_description || payload.error || "OAuth token request failed")
  return payload
}

function microsoftStart(req, res) {
  if (!config.status.microsoftConfigured) return res.status(503).json({ error: "Microsoft OAuth is not configured in .env" })
  const state = randomState()
  req.session.microsoftState = state
  const params = new URLSearchParams({
    client_id: config.microsoft.clientId,
    response_type: "code",
    redirect_uri: config.microsoft.redirectUri,
    response_mode: "query",
    scope: microsoftScopes.join(" "),
    state,
    prompt: "select_account",
  })
  res.redirect(`https://login.microsoftonline.com/${encodeURIComponent(config.microsoft.tenantId)}/oauth2/v2.0/authorize?${params}`)
}

async function microsoftCallback(req, res, next) {
  try {
    if (!req.query.code || req.query.state !== req.session.microsoftState) throw new Error("Invalid Microsoft OAuth callback state")
    const token = await tokenRequest(`https://login.microsoftonline.com/${encodeURIComponent(config.microsoft.tenantId)}/oauth2/v2.0/token`, {
      client_id: config.microsoft.clientId,
      client_secret: config.microsoft.clientSecret,
      code: req.query.code,
      redirect_uri: config.microsoft.redirectUri,
      grant_type: "authorization_code",
      scope: microsoftScopes.join(" "),
    })
    const profileResponse = await fetch("https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName", { headers: { Authorization: `Bearer ${token.access_token}` } })
    const profile = await profileResponse.json()
    req.session.microsoft = {
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      expiresAt: Date.now() + Number(token.expires_in || 3600) * 1000,
      profile: { id: profile.id, name: profile.displayName, email: profile.mail || profile.userPrincipalName },
    }
    delete req.session.microsoftState
    res.redirect(`${config.frontendUrl}/?connected=microsoft`)
  } catch (error) { next(error) }
}

function googleStart(req, res) {
  if (!config.status.googleConfigured) return res.status(503).json({ error: "Google OAuth is not configured in .env" })
  const state = randomState()
  req.session.googleState = state
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: "code",
    scope: googleScopes.join(" "),
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: "consent select_account",
    state,
  })
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`)
}

async function googleCallback(req, res, next) {
  try {
    if (!req.query.code || req.query.state !== req.session.googleState) throw new Error("Invalid Google OAuth callback state")
    const token = await tokenRequest("https://oauth2.googleapis.com/token", {
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      code: req.query.code,
      redirect_uri: config.google.redirectUri,
      grant_type: "authorization_code",
    })
    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${token.access_token}` } })
    const profile = await profileResponse.json()
    req.session.google = {
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      expiresAt: Date.now() + Number(token.expires_in || 3600) * 1000,
      profile: { id: profile.sub, name: profile.name, email: profile.email },
    }
    delete req.session.googleState
    res.redirect(`${config.frontendUrl}/?connected=google`)
  } catch (error) { next(error) }
}

async function ensureMicrosoft(req) {
  const session = req.session.microsoft
  if (!session) throw Object.assign(new Error("Connect a Microsoft account in Settings"), { status: 401 })
  if (session.expiresAt > Date.now() + 60_000) return session.accessToken
  if (!session.refreshToken) throw Object.assign(new Error("Reconnect the Microsoft account"), { status: 401 })
  const token = await tokenRequest(`https://login.microsoftonline.com/${encodeURIComponent(config.microsoft.tenantId)}/oauth2/v2.0/token`, {
    client_id: config.microsoft.clientId,
    client_secret: config.microsoft.clientSecret,
    refresh_token: session.refreshToken,
    grant_type: "refresh_token",
    scope: microsoftScopes.join(" "),
  })
  session.accessToken = token.access_token
  session.refreshToken = token.refresh_token || session.refreshToken
  session.expiresAt = Date.now() + Number(token.expires_in || 3600) * 1000
  return session.accessToken
}

async function ensureGoogle(req) {
  const session = req.session.google
  if (!session) throw Object.assign(new Error("Connect a Google account in Settings"), { status: 401 })
  if (session.expiresAt > Date.now() + 60_000) return session.accessToken
  if (!session.refreshToken) throw Object.assign(new Error("Reconnect the Google account"), { status: 401 })
  const token = await tokenRequest("https://oauth2.googleapis.com/token", {
    client_id: config.google.clientId,
    client_secret: config.google.clientSecret,
    refresh_token: session.refreshToken,
    grant_type: "refresh_token",
  })
  session.accessToken = token.access_token
  session.expiresAt = Date.now() + Number(token.expires_in || 3600) * 1000
  return session.accessToken
}

function connectionStatus(req) {
  return {
    gemini: { configured: config.status.geminiConfigured, model: config.gemini.model },
    microsoft: { configured: config.status.microsoftConfigured, connected: Boolean(req.session.microsoft), profile: req.session.microsoft?.profile || null },
    google: { configured: config.status.googleConfigured, connected: Boolean(req.session.google), profile: req.session.google?.profile || null },
  }
}

module.exports = {
  microsoftStart,
  microsoftCallback,
  googleStart,
  googleCallback,
  ensureMicrosoft,
  ensureGoogle,
  connectionStatus,
}
