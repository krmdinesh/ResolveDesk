const {
    analyzeIssue
} = require("../services/troubleshootingService");

const {
    generateSuggestion
} = require("../services/geminiService");

const {
    reserveGeminiRequest
} = require("../services/geminiQuota");

let requestTimes = [];

function allowLocalGeminiRequest() {
    const now = Date.now();

    requestTimes = requestTimes.filter(
        (time) => now - time < 86400000
    );

    const recentRequests = requestTimes.filter(
        (time) => now - time < 60000
    );

    if (
        recentRequests.length >= 5 ||
        requestTimes.length >= 30
    ) {
        return false;
    }

    requestTimes.push(now);
    return true;
}

function hasCloudGeminiAccess(user) {
    if (process.env.GEMINI_CLOUD_ENABLED !== "true") {
        return false;
    }

    const allowedIds = new Set(
        (process.env.GEMINI_ALLOWED_USER_IDS || "")
            .split(",")
            .map(id => id.trim().toLowerCase())
            .filter(id => /^[a-f0-9]{24}$/.test(id))
    );

    const userId = String(user?._id || "").toLowerCase();

    return allowedIds.has(userId);
}

const suggestSolution = async (req, res) => {
    try {
        const {
            title,
            description = "",
            useAI = false
        } = req.body || {};

        if (
            typeof title !== "string" ||
            !title.trim() ||
            title.length > 150 ||
            typeof description !== "string" ||
            description.length > 3000
        ) {
            return res.status(400).json({
                message: "Please enter valid issue details"
            });
        }

        const fallback = analyzeIssue(
            title,
            description
        );

        if (useAI !== true) {
            return res.json(fallback);
        }

        const isCloud =
            process.env.NODE_ENV === "production";

        if (
            isCloud &&
            !hasCloudGeminiAccess(req.user)
        ) {
            return res.json({
                ...fallback,
                source: "knowledge-base (AI unavailable for this account)"
            });
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.json({
                ...fallback,
                source: "knowledge-base (Gemini unavailable)"
            });
        }

        let allowed;

        try {
            allowed = isCloud
                ? await reserveGeminiRequest()
                : allowLocalGeminiRequest();

        } catch (error) {
            console.error(
                "Gemini quota check failed:",
                error.name
            );

            return res.json({
                ...fallback,
                source: "knowledge-base (AI usage check unavailable)"
            });
        }

        if (!allowed) {
            return res.json({
                ...fallback,
                source: "knowledge-base (AI limit reached)"
            });
        }

        try {
            const result = await generateSuggestion(
                title,
                description
            );

            return res.json(result);

        } catch (error) {
            console.error(
                "Gemini request failed:",
                /^Gemini API HTTP \d{3}$/.test(error.message)
                    ? error.message
                    : error.name
            );

            return res.json({
                ...fallback,
                source: "knowledge-base (Gemini unavailable)"
            });
        }

    } catch (error) {
        res.status(500).json({
            message: "Unable to analyze issue"
        });
    }
};

module.exports = {
    suggestSolution
};