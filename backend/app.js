import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import authrouter from "./api/routes/auth.routes.js";
import organizationRouter from "./api/routes/organization.routes.js";
import frameworkRouter from "./api/routes/framework.route.js";
import productRoute from "./api/routes/product.routes.js";
import complianceRouter from "./api/routes/compliance.routes.js";
import cors from "cors";
import mongoose from "mongoose";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
dotenv.config({ quiet: true });
const app = express();

// In production the app runs behind the host's HTTPS proxy (e.g. Render).
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

//  middleware:
app.use(express.json());
app.use(cookieParser());

// cors:
// The frontend (Vite) runs on port 5173 by default. `credentials` must be
// true for the browser to send the auth cookie.
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        methods: ["GET","POST","PUT","PATCH","DELETE"],
        credentials: true,
    }));

//  routes
app.use("/api/auth", authrouter);
app.use("/api/organization", organizationRouter);
app.use("/api/framework", frameworkRouter);
app.use("/api/product", productRoute)
app.use("/api/compliance", complianceRouter);

// Health check for the hosting platform: 200 only when the database is connected.
app.get("/api/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ status: connected ? "ok" : "starting", database: connected ? "connected" : "disconnected" });
});

// Unknown API routes get a JSON 404 instead of the frontend page.
app.use("/api", (req, res) => res.status(404).json({ message: "Not found" }));

// Serve the built frontend (frontend/dist) from the same origin as the API,
// so the SameSite=strict login cookie works. Any other GET falls back to
// index.html so the app's own routes (e.g. /products/123) load directly.
const frontendDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../frontend/dist");
if (existsSync(path.join(frontendDist, "index.html"))) {
    app.use(express.static(frontendDist, { index: false, maxAge: "1h" }));
    app.use((req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        res.sendFile(path.join(frontendDist, "index.html"));
    });
}

export default app;