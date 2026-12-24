require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const helmet = require("helmet");
const path = require("path");
const fs = require("fs");
const { rateLimit } = require("express-rate-limit");

const authRoutes = require("./routes/authRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const commentRoutes = require("./routes/commentRoutes");
const assistantRoutes = require("./routes/assistantRoutes");

const initializeSocket = require("./config/socket");

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error("Required environment variables are missing");
    process.exit(1);
}

const app = express();
const server = http.createServer(app);

const isProduction = process.env.NODE_ENV === "production";

const serveFrontend = process.env.SERVE_FRONTEND === "true";

const frontendPath = path.join(__dirname, "public");

let allowedOrigin;

try {
    const origin = new URL(
        process.env.CLIENT_ORIGIN ||
        process.env.RENDER_EXTERNAL_URL ||
        "http://localhost:5173"
    );

    if (!["http:", "https:"].includes(origin.protocol)) {
        throw new Error("Invalid protocol");
    }

    allowedOrigin = origin.origin;

} catch {
    console.error("Invalid client origin configuration");
    process.exit(1);
}

if (
    serveFrontend &&
    !fs.existsSync(path.join(frontendPath, "index.html"))
) {
    console.error("Frontend production build is missing");
    process.exit(1);
}

if (process.env.TRUST_PROXY === "1") {
    app.set("trust proxy", 1);
}

const io = initializeSocket(server, allowedOrigin);

app.set("io", io);
app.disable("x-powered-by");

const useHttpsHeaders =
    isProduction && allowedOrigin.startsWith("https://");

app.use(helmet({
    strictTransportSecurity: useHttpsHeaders
        ? undefined
        : false,

    contentSecurityPolicy: {
        directives: {
            "connect-src": [
                "'self'",
                allowedOrigin.replace(/^http/, "ws")
            ],

            "upgrade-insecure-requests": useHttpsHeaders
                ? []
                : null
        }
    }
}));

app.use(cors({
    origin: allowedOrigin,

    methods: ["GET", "POST", "PATCH"],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ]
}));

const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
        message: "Too many API requests. Please try again later."
    }
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,

    message: {
        message: "Too many login attempts. Please try again later."
    }
});

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
        message: "Too many registration attempts. Please try again later."
    }
});

app.get("/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.setHeader("Cache-Control", "no-store");

    res.status(connected ? 200 : 503).json({
        status: connected ? "healthy" : "unhealthy",
        database: connected ? "connected" : "disconnected"
    });
});

app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});

app.use("/api", apiLimiter);

app.use("/api/auth/login", loginLimiter);

app.use("/api/auth/register", registerLimiter);

app.use(express.json({
    limit: "32kb"
}));

app.use("/api/auth", authRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/assistant", assistantRoutes);

app.use("/api", (req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

if (serveFrontend) {
    app.use(express.static(frontendPath));

    app.get(/.*/, (req, res, next) => {
        if (
            req.path.startsWith("/socket.io") ||
            path.extname(req.path) ||
            !req.accepts("html")
        ) {
            return next();
        }

        res.sendFile(
            path.join(frontendPath, "index.html")
        );
    });

} else {
    app.get("/", (req, res) => {
        res.send("ResolveDesk Backend is Running");
    });
}

app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            message: "Request body is too large"
        });
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Invalid JSON request"
        });
    }

    console.error("Server error:", error.name);

    res.status(500).json({
        message: "Internal Server Error"
    });
});

const PORT = Number(process.env.PORT || 5000);

const DB_NAME =
    process.env.MONGO_DB_NAME || "resolvedesk";

mongoose.connect(process.env.MONGO_URI, {
    dbName: DB_NAME
})
.then(() => {
    console.log("MongoDB Connected Successfully");

    server.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on port ${PORT}`);
        console.log("Socket.IO Server Ready");
        console.log("Security Middleware Activated");
        console.log(
            `Frontend serving: ${serveFrontend ? "Enabled" : "Disabled"}`
        );
    });
})
.catch(() => {
    console.error("MongoDB Connection Failed");
    process.exit(1);
});