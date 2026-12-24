const knowledgeBase = [
    {
        issue: "WiFi or internet connectivity",
        category: "network",
        keywords: [
            "wifi", "wi fi", "internet", "network",
            "no internet", "connection lost", "cannot connect"
        ],
        steps: [
            "Check whether WiFi is enabled.",
            "Make sure airplane mode is disabled.",
            "Disconnect and reconnect to the approved WiFi network.",
            "Restart your computer.",
            "Contact IT support if the problem continues."
        ]
    },
    {
        issue: "Slow computer performance",
        category: "hardware",
        keywords: [
            "slow laptop", "slow computer", "slow pc",
            "hanging", "freezing", "high cpu", "high memory"
        ],
        steps: [
            "Save your work.",
            "Close unnecessary applications.",
            "Check CPU and memory usage in Task Manager.",
            "Check available storage space.",
            "Restart the computer."
        ]
    },
    {
        issue: "Application error",
        category: "software",
        keywords: [
            "application", "software", "app crash",
            "not responding", "installation", "application error"
        ],
        steps: [
            "Save any unsaved work if possible.",
            "Close and reopen the application.",
            "Check for approved application updates.",
            "Record the exact error message.",
            "Contact IT support if the error continues."
        ]
    },
    {
        issue: "Account or login problem",
        category: "account",
        keywords: [
            "password", "login", "sign in",
            "account locked", "forgot password", "access denied"
        ],
        steps: [
            "Check your username and keyboard settings.",
            "Use the official password reset process.",
            "Do not share your password with anyone.",
            "Contact the authorized IT support team if your account is locked."
        ]
    },
    {
        issue: "Printer problem",
        category: "hardware",
        keywords: [
            "printer", "printing", "print job",
            "paper jam", "printer offline"
        ],
        steps: [
            "Check that the printer is powered on.",
            "Check the paper and ink levels.",
            "Verify that the correct printer is selected.",
            "Check the print queue.",
            "Report the issue to IT if unresolved."
        ]
    },
    {
        issue: "Email problem",
        category: "software",
        keywords: [
            "email", "outlook", "mail",
            "cannot send email", "mailbox"
        ],
        steps: [
            "Check your internet connection.",
            "Check your mailbox storage.",
            "Verify the recipient email address.",
            "Restart the email application.",
            "Contact IT support if the problem continues."
        ]
    },
    {
        issue: "VPN connectivity",
        category: "network",
        keywords: [
            "vpn", "vpn disconnected",
            "remote access", "vpn connection"
        ],
        steps: [
            "Check your internet connection.",
            "Open the approved company VPN application.",
            "Verify that you are using the correct account.",
            "Reconnect to the VPN.",
            "Contact IT support if the connection fails."
        ]
    },
    {
        issue: "Battery or charging problem",
        category: "hardware",
        keywords: [
            "battery", "charging", "charger",
            "not charging", "power adapter"
        ],
        steps: [
            "Save your work.",
            "Check whether the approved charger is connected.",
            "Check the Windows battery indicator.",
            "Report persistent charging problems to IT support."
        ]
    }
];

function normalize(value) {
    return String(value)
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
        .replace(/\s+/g, " ");
}

function matchesPhrase(text, phrase) {
    return ` ${text} `.includes(
        ` ${normalize(phrase)} `
    );
}

function calculatePriority(text) {
    const criticalKeywords = [
        "company wide outage",
        "all employees affected",
        "entire office offline",
        "production server down"
    ];

    const highKeywords = [
        "multiple users affected",
        "unable to work",
        "work completely blocked",
        "business critical",
        "urgent deadline"
    ];

    if (criticalKeywords.some(
        (word) => matchesPhrase(text, word)
    )) {
        return "critical";
    }

    if (highKeywords.some(
        (word) => matchesPhrase(text, word)
    )) {
        return "high";
    }

    return "medium";
}

function analyzeIssue(title, description) {
    const text = normalize(
        `${title} ${description}`
    );

    let bestMatch = null;
    let highestScore = 0;

    for (const item of knowledgeBase) {
        let score = 0;

        for (const keyword of item.keywords) {
            if (matchesPhrase(text, keyword)) {
                score += normalize(keyword)
                    .split(" ").length;
            }
        }

        if (score > highestScore) {
            highestScore = score;
            bestMatch = item;
        }
    }

    const priority = calculatePriority(text);

    if (!bestMatch) {
        return {
            issue: "Unrecognized issue",
            category: "other",
            priority,
            steps: [
                "Describe the issue in more detail.",
                "Record the exact error message.",
                "Submit the ticket for IT support."
            ],
            source: "knowledge-base",
            matched: false
        };
    }

    return {
        issue: bestMatch.issue,
        category: bestMatch.category,
        priority,
        steps: bestMatch.steps,
        source: "knowledge-base",
        matched: true
    };
}

module.exports = {
    analyzeIssue
};