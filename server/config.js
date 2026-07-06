const path = require("path")
const dotenv = require("dotenv")

const workspaceRoot = path.resolve(__dirname, "..")
dotenv.config({ path: path.join(workspaceRoot, ".env") })

function configured(...values) {
  return values.every((value) => typeof value === "string" && value.trim().length > 0)
}

const config = {
  workspaceRoot,
  sampleRoot: path.join(workspaceRoot, "sample"),
  dataRoot: path.join(workspaceRoot, ".data"),
  frontendDist: path.join(workspaceRoot, "preview", "dist"),
  port: Number(process.env.API_PORT || 8787),
  host: process.env.HOST || "0.0.0.0",
  isProduction: process.env.NODE_ENV === "production",
  frontendUrl: process.env.FRONTEND_URL || "http://127.0.0.1:8181",
  sessionSecret: process.env.SESSION_SECRET || "local-development-only-change-me",
  cookieSecure: process.env.COOKIE_SECURE === undefined ? process.env.NODE_ENV === "production" : process.env.COOKIE_SECURE === "true",
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || "",
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  },
  microsoft: {
    clientId: process.env.MICROSOFT_CLIENT_ID || "",
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET || "",
    tenantId: process.env.MICROSOFT_TENANT_ID || "common",
    redirectUri: process.env.MICROSOFT_REDIRECT_URI || "http://127.0.0.1:8787/api/auth/microsoft/callback",
    siteId: process.env.MICROSOFT_SHAREPOINT_SITE_ID || "",
    driveId: process.env.MICROSOFT_DRIVE_ID || "",
    rootFolder: process.env.MICROSOFT_ROOT_FOLDER || "",
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    redirectUri: process.env.GOOGLE_REDIRECT_URI || "http://127.0.0.1:8787/api/auth/google/callback",
    rootFolderId: process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || "root",
  },
  defaults: {
    projectName: process.env.DEFAULT_PROJECT_NAME || "",
    deleteImportsAfterGeneration: process.env.DELETE_IMPORTS_AFTER_GENERATION === "true",
    autoPublish: process.env.AUTO_PUBLISH === "true",
  },
}

config.status = {
  geminiConfigured: configured(config.gemini.apiKey),
  microsoftConfigured: configured(config.microsoft.clientId, config.microsoft.clientSecret, config.microsoft.redirectUri),
  googleConfigured: configured(config.google.clientId, config.google.clientSecret, config.google.redirectUri),
}

module.exports = { config }
