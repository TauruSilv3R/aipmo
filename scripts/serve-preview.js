const { spawn } = require("child_process")
const path = require("path")

const port = Number(process.env.PORT || 8181)
const root = path.resolve(__dirname, "..", "preview")
const workspace = path.resolve(__dirname, "..")
const api = spawn(
  "npm run start:api",
  { cwd: workspace, stdio: "inherit", shell: true },
)
const web = spawn(
  `npm run dev -- --host 127.0.0.1 --port ${port}`,
  { cwd: root, stdio: "inherit", shell: true },
)

let closing = false
function stop(code = 0) {
  if (closing) return
  closing = true
  api.kill("SIGTERM")
  web.kill("SIGTERM")
  process.exit(code)
}

api.on("exit", (code) => { if (!closing && code) stop(code) })
web.on("exit", (code) => { if (!closing && code) stop(code) })

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => stop(0))
}
