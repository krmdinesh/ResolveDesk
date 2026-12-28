const crypto = require("crypto");

function normalizeIp(ip) {
    return String(ip || "")
        .trim()
        .replace(/^::ffff:/i, "");
}

function configureProxy(app) {
    const value = process.env.TRUST_PROXY || "0";

    if (!/^[0-5]$/.test(value)) {
        throw new Error("Invalid TRUST_PROXY configuration");
    }

    const hops = Number(value);

    app.set("trust proxy", hops === 0 ? false : hops);

    const token = process.env.PROXY_DIAGNOSTIC_TOKEN;

    if (!token || token.length < 32) return;

    app.get("/internal/proxy-check", (req, res) => {
        const provided = Buffer.from(
            req.get("X-Proxy-Diagnostic-Token") || ""
        );

        const expectedToken = Buffer.from(token);

        if (
            provided.length !== expectedToken.length ||
            !crypto.timingSafeEqual(provided, expectedToken)
        ) {
            return res.status(404).json({
                message: "Route not found"
            });
        }

        const expectedIp = normalizeIp(
            req.get("X-Expected-Client-IP")
        );

        const chain = [
            req.socket.remoteAddress,
            ...String(req.get("X-Forwarded-For") || "")
                .split(",")
                .map(ip => ip.trim())
                .filter(Boolean)
                .reverse()
        ].map(normalizeIp);

        res.setHeader("Cache-Control", "no-store");

        res.json({
            configuredHops: hops,
            chainLength: chain.length,
            matchingHops: chain.flatMap(
                (ip, index) =>
                    expectedIp && ip === expectedIp
                        ? [index]
                        : []
            ),
            resolvedIpMatches: Boolean(expectedIp) &&
                normalizeIp(req.ip) === expectedIp
        });
    });
}

module.exports = configureProxy;