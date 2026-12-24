const test = require("node:test");
const assert = require("node:assert/strict");

const {
    analyzeIssue
} = require("../services/troubleshootingService");

const BASE_URL = "http://localhost:5000";

async function request(path, options = {}) {
    return fetch(`${BASE_URL}${path}`, {
        ...options,
        signal: AbortSignal.timeout(20000)
    });
}

test("WiFi issue classification", () => {
    const result = analyzeIssue(
        "Laptop WiFi not working",
        "Unable to connect to internet"
    );

    assert.equal(result.category, "network");
    assert.equal(result.matched, true);
});

test("Password issue classification", () => {
    const result = analyzeIssue(
        "Forgot password",
        "Unable to login"
    );

    assert.equal(result.category, "account");
});

test("Printer issue classification", () => {
    const result = analyzeIssue(
        "Printer offline",
        "Unable to print documents"
    );

    assert.equal(result.category, "hardware");
});

test("High priority detection", () => {
    const result = analyzeIssue(
        "Laptop WiFi issue",
        "Unable to work"
    );

    assert.equal(result.priority, "high");
});

test("Critical priority detection", () => {
    const result = analyzeIssue(
        "Network problem",
        "Entire office offline"
    );

    assert.equal(result.priority, "critical");
});

test("Unknown issue fallback", () => {
    const result = analyzeIssue(
        "Unidentified issue",
        "Unclear problem"
    );

    assert.equal(result.matched, false);
    assert.equal(result.category, "other");
});

test("Backend health check", async () => {
    const response = await request("/");

    assert.equal(response.status, 200);
});

test("Helmet security headers", async () => {
    const response = await request("/");

    assert.equal(
        response.headers.get("x-content-type-options"),
        "nosniff"
    );
});

test("Protected tickets API rejects missing token", async () => {
    const response = await request("/api/tickets");

    assert.equal(response.status, 401);
});

test("Invalid API route", async () => {
    const response = await request("/api/unknown");

    assert.equal(response.status, 404);
});

test("Invalid JSON request protection", async () => {
    const response = await request("/api/assistant/suggest", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: "{invalid json"
    });

    assert.equal(response.status, 400);
});

test("Large request body protection", async () => {
    const response = await request("/api/assistant/suggest", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            value: "a".repeat(35000)
        })
    });

    assert.equal(response.status, 413);
});

test(
    "Employee authentication, authorization and ticket access",
    {
        skip: !process.env.TEST_EMAIL ||
              !process.env.TEST_PASSWORD
    },
    async () => {
        const login = await request("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: process.env.TEST_EMAIL,
                password: process.env.TEST_PASSWORD
            })
        });

        assert.equal(login.status, 200);

        const session = await login.json();

        assert.ok(session.token);

        const headers = {
            Authorization: `Bearer ${session.token}`
        };

        const me = await request("/api/auth/me", {
            headers
        });

        assert.equal(me.status, 200);

        const profile = await me.json();

        assert.equal(profile.role, "employee");

        const engineers = await request(
            "/api/tickets/engineers",
            { headers }
        );

        assert.equal(engineers.status, 403);

        const response = await request("/api/tickets", {
            headers
        });

        assert.equal(response.status, 200);

        const data = await response.json();

        assert.ok(Array.isArray(data.tickets));

        for (const ticket of data.tickets) {
            const owner =
                ticket.createdBy?._id ||
                ticket.createdBy;

            assert.equal(
                String(owner),
                String(profile.id)
            );
        }

        const assistant = await request(
            "/api/assistant/suggest",
            {
                method: "POST",
                headers: {
                    ...headers,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: "WiFi problem",
                    description: "No internet",
                    useAI: false
                })
            }
        );

        assert.equal(assistant.status, 200);

        const suggestion = await assistant.json();

        assert.equal(suggestion.category, "network");
        assert.equal(suggestion.source, "knowledge-base");
    }
);