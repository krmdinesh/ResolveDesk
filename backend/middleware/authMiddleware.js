const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token required"
        });
    }

    const token = authHeader.split(" ")[1];

    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"],
            issuer: "resolvedesk-api",
            audience: "resolvedesk-web"
        });

        if (
            !/^[a-f0-9]{24}$/i.test(decoded.sub) ||
            !Number.isFinite(decoded.exp)
        ) {
            throw new Error("Invalid token");
        }

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

    try {
        const user = await User.findById(decoded.sub);

        if (!user || !user.isActive) {
            return res.status(401).json({
                message: "Account unavailable"
            });
        }

        req.user = user;
        next();

    } catch (error) {
        res.status(500).json({
            message: "Authentication failed"
        });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Permission denied"
            });
        }

        next();
    };
};

module.exports = { protect, authorize };