function configureProxy(app) {
    const value = process.env.TRUST_PROXY || "0";

    if (!/^[0-5]$/.test(value)) {
        throw new Error("Invalid TRUST_PROXY configuration");
    }

    const hops = Number(value);

    app.set("trust proxy", hops === 0 ? false : hops);
}

module.exports = configureProxy;