const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

function initializeSocket(
    server,
    allowedOrigin = "http://localhost:5173"
) {
    const io = new Server(server, {
        cors: {
            origin: allowedOrigin,
            methods: ["GET", "POST"]
        },

        allowRequest: (req, callback) => {
            const origin = req.headers.origin;

            callback(
                null,
                !origin || origin === allowedOrigin
            );
        }
    });

    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token || typeof token !== "string") {
                return next(new Error("Token required"));
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET,
                {
                    algorithms: ["HS256"],
                    issuer: "resolvedesk-api",
                    audience: "resolvedesk-web"
                }
            );

            if (
                !/^[a-f0-9]{24}$/i.test(decoded.sub || "") ||
                !Number.isFinite(decoded.exp)
            ) {
                return next(new Error("Invalid token"));
            }

            const user = await User.findById(decoded.sub);

            if (!user || !user.isActive) {
                return next(new Error("Access denied"));
            }

            socket.data.userId = user._id.toString();
            socket.data.role = user.role;
            socket.data.expiresAt = decoded.exp * 1000;

            next();

        } catch (error) {
            next(new Error("Authentication failed"));
        }
    });

    io.on("connection", (socket) => {
        socket.join(`user:${socket.data.userId}`);

        if (socket.data.role === "admin") {
            socket.join("role:admin");
        }

        const expiryTimer = setTimeout(() => {
            socket.disconnect(true);
        }, Math.min(
            2147483647,
            Math.max(
                0,
                socket.data.expiresAt - Date.now()
            )
        ));

        console.log("Socket connected:", socket.data.role);

        socket.on("disconnect", () => {
            clearTimeout(expiryTimer);
            console.log("Socket disconnected");
        });
    });

    return io;
}

module.exports = initializeSocket;