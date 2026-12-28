const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const crypto = require("crypto");

const {
    reserveGeminiRequest
} = require("../services/geminiQuota");

const {
    suggestSolution
} = require("../controllers/assistantController");

let isTemporaryMongo = false;

try {
    const uri = new URL(process.env.MONGO_URI);
    isTemporaryMongo =
        uri.protocol === "mongodb:" &&
        uri.hostname === "mongo";
} catch {}

test("Cloud Gemini rejects unauthorized accounts", async () => {
    const keys = [
        "NODE_ENV",
        "GEMINI_CLOUD_ENABLED",
        "GEMINI_ALLOWED_USER_IDS",
        "GEMINI_API_KEY"
    ];

    const previous = Object.fromEntries(
        keys.map(key => [key, process.env[key]])
    );

    try {
        process.env.NODE_ENV = "production";
        process.env.GEMINI_CLOUD_ENABLED = "true";
        process.env.GEMINI_ALLOWED_USER_IDS =
            "000000000000000000000001";

        delete process.env.GEMINI_API_KEY;

        let output;

        const res = {
            status() {
                return this;
            },
            json(data) {
                output = data;
                return this;
            }
        };

        await suggestSolution({
            user: {
                _id: "000000000000000000000002"
            },
            body: {
                title: "WiFi not working",
                description: "Demo network issue",
                useAI: true
            }
        }, res);

        assert.equal(
            output.source,
            "knowledge-base (AI unavailable for this account)"
        );

        await suggestSolution({
            user: {
                _id: "000000000000000000000001"
            },
            body: {
                title: "WiFi not working",
                useAI: true
            }
        }, res);

        assert.equal(
            output.source,
            "knowledge-base (Gemini unavailable)"
        );

    } finally {
        for (const key of keys) {
            if (previous[key] === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = previous[key];
            }
        }
    }
});

test("Persistent Gemini quota limits", {
    skip: !isTemporaryMongo
}, async () => {
    await mongoose.connect(process.env.MONGO_URI, {
        dbName: "resolvedesk_ci_quota_test"
    });

    const collection = mongoose.connection.db.collection(
        "quota_" + crypto.randomBytes(8).toString("hex")
    );

    const start = Date.UTC(2026, 0, 1);

    try {
        assert.equal(
            await reserveGeminiRequest(collection, start),
            true
        );

        assert.equal(
            await reserveGeminiRequest(collection, start),
            true
        );

        assert.equal(
            await reserveGeminiRequest(collection, start),
            false
        );

        for (let minute = 1; minute <= 4; minute++) {
            const time = start + minute * 60000;

            assert.equal(
                await reserveGeminiRequest(collection, time),
                true
            );

            assert.equal(
                await reserveGeminiRequest(collection, time),
                true
            );
        }

        assert.equal(
            await reserveGeminiRequest(
                collection,
                start + 5 * 60000
            ),
            false
        );

        assert.equal(
            await reserveGeminiRequest(
                collection,
                start + 86400000
            ),
            true
        );

    } finally {
        try {
            await collection.drop();
        } finally {
            await mongoose.disconnect();
        }
    }
});