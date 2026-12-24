require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const helmet = require("helmet");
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

const io = initializeSocket(server);

app.set("io", io);
app.disable("x-powered-by");

const isProduction = process.env.NODE_ENV === "production";

app.use(helmet({
    strictTransportSecurity: isProduction
        ? undefined
        : false,

    contentSecurityPolicy: {
        directives: {
            "upgrade-insecure-requests": isProduction
                ? []
                : null
        }
    }
}));

app.use(cors({
    origin: "http://localhost:5173",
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

app.get("/", (req, res) => {
    res.send("ResolveDesk Backend is Running");
});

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

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI, {
    dbName: "resolvedesk"
})
.then(() => {
    console.log("MongoDB Connected Successfully");

    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        console.log("Socket.IO Server Ready");
        console.log("Security Middleware Activated");
    });
})
.catch(() => {
    console.error("MongoDB Connection Failed");
    process.exit(1);
});