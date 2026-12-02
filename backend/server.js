import "dotenv/config"
import app from "./app.js"
import { db } from "./config/db.js"

// Refuse to start without the settings the app can't work without, instead
// of failing later with a cryptic error (e.g. at sign-in).
const missing = ["MONGO_URL", "JWT_SECRET"].filter((key) => !process.env[key]?.trim());
if (missing.length) {
    console.error(`Missing ${missing.join(" and ")} in backend/.env (looked in ${process.cwd()}). See backend/.env.example.`)
    process.exit(1)
}

const port = process.env.PORT || 3000;

//db
db()

//localhost
// Express 5 calls this callback with an error when the server fails to
// start (e.g. the port is taken), so check it before saying we're running.
app.listen(port, (err) => {
    if (err?.code === "EADDRINUSE") {
        console.error(`Port ${port} is already in use: another copy of the backend (or another program) is still running. Stop it, then start this one again.`)
        process.exit(1)
    }
    if (err) {
        console.error(err)
        process.exit(1)
    }
    console.log(`Backend running at http://localhost:${port} (process id ${process.pid})`)
})
