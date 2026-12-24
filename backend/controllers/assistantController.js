const {
    analyzeIssue
} = require("../services/troubleshootingService");

const {
    generateSuggestion
} = require("../services/geminiService");

let requestTimes = [];

function allowGeminiRequest() {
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

        if (!allowGeminiRequest()) {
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