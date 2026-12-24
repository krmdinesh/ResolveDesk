import { useState } from "react";
import axios from "axios";

import {
    Lightbulb,
    Search,
    CheckCircle,
    Sparkles
} from "lucide-react";

const initialForm = {
    title: "",
    description: "",
    category: "hardware",
    priority: "medium"
};

export default function TicketForm({
    session,
    onCreate,
    onCancel,
    pending
}) {
    const [form, setForm] = useState(initialForm);
    const [suggestion, setSuggestion] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [allowCloud, setAllowCloud] = useState(false);
    const [error, setError] = useState("");

    const changeIssue = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value
        }));

        setSuggestion(null);
        setAllowCloud(false);
        setError("");
    };

    const analyzeIssue = async (useAI) => {
        if (
            !form.title.trim() ||
            analyzing ||
            pending ||
            (useAI && !allowCloud)
        ) {
            return;
        }

        setAnalyzing(true);
        setSuggestion(null);
        setError("");

        if (useAI) {
            setAllowCloud(false);
        }

        try {
            const response = await axios.post(
                "/api/assistant/suggest",
                {
                    title: form.title,
                    description: form.description,
                    useAI
                },
                {
                    headers: {
                        Authorization: `Bearer ${session.token}`
                    },
                    timeout: 70000
                }
            );

            setSuggestion(response.data);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to analyze issue"
            );

        } finally {
            setAnalyzing(false);
        }
    };

    const applySuggestion = () => {
        if (!suggestion) return;

        setForm((previous) => ({
            ...previous,
            category: suggestion.category,
            priority: suggestion.priority
        }));
    };

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();

                if (!pending && !analyzing) {
                    onCreate(form);
                }
            }}
            className="bg-white border border-slate-200 p-6 rounded-xl mb-6 space-y-4"
        >

            <h2 className="text-xl font-bold">
                Create Support Ticket
            </h2>

            <input
                required
                maxLength={150}
                disabled={analyzing || pending}
                placeholder="Ticket title"
                value={form.title}
                onChange={(event) =>
                    changeIssue("title", event.target.value)
                }
                className="w-full border border-slate-300 rounded-lg p-3"
            />

            <textarea
                required
                maxLength={3000}
                rows={4}
                disabled={analyzing || pending}
                placeholder="Describe your issue..."
                value={form.description}
                onChange={(event) =>
                    changeIssue("description", event.target.value)
                }
                className="w-full border border-slate-300 rounded-lg p-3"
            />

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">

                <p className="font-semibold mb-3">
                    Troubleshooting Assistant
                </p>

                <label className="flex items-start gap-2 text-sm text-slate-600 mb-4">

                    <input
                        type="checkbox"
                        checked={allowCloud}
                        disabled={analyzing || pending}
                        onChange={(event) =>
                            setAllowCloud(event.target.checked)
                        }
                        className="mt-1"
                    />

                    <span>
                        Allow sending this ticket title and description
                        to Google Gemini for AI analysis.
                        Free-tier data may be used for product improvement.
                        Do not include sensitive or confidential information.
                    </span>

                </label>

                <div className="flex flex-wrap gap-3">

                    <button
                        type="button"
                        disabled={
                            !form.title.trim() ||
                            analyzing ||
                            pending
                        }
                        onClick={() => analyzeIssue(false)}
                        className="bg-slate-800 text-white px-4 py-3 rounded-lg flex items-center gap-2 disabled:opacity-50"
                    >
                        <Search size={18} />
                        Knowledge Base
                    </button>

                    <button
                        type="button"
                        disabled={
                            !form.title.trim() ||
                            !allowCloud ||
                            analyzing ||
                            pending
                        }
                        onClick={() => analyzeIssue(true)}
                        className="bg-indigo-600 text-white px-4 py-3 rounded-lg flex items-center gap-2 disabled:opacity-50"
                    >
                        <Sparkles size={18} />
                        Analyze with Gemini AI
                    </button>

                </div>

                {analyzing && (
                    <p className="text-indigo-600 text-sm mt-3">
                        Analyzing your issue, please wait...
                    </p>
                )}

            </div>

            {error && (
                <p className="bg-red-50 text-red-600 p-3 rounded-lg">
                    {error}
                </p>
            )}

            {suggestion && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5 space-y-4">

                    <div className="flex items-center gap-2 text-indigo-700 font-bold">
                        {suggestion.source === "Gemini AI"
                            ? <Sparkles size={22} />
                            : <Lightbulb size={22} />
                        }

                        {suggestion.source === "Gemini AI"
                            ? "Gemini AI Recommendations"
                            : "Knowledge Base Recommendations"
                        }
                    </div>

                    <h3 className="font-semibold">
                        {suggestion.issue}
                    </h3>

                    <div className="grid grid-cols-2 gap-3">

                        <div className="bg-white p-3 rounded-lg">
                            <p className="text-sm text-slate-500">
                                Suggested Category
                            </p>

                            <p className="font-semibold capitalize">
                                {suggestion.category}
                            </p>
                        </div>

                        <div className="bg-white p-3 rounded-lg">
                            <p className="text-sm text-slate-500">
                                Suggested Priority
                            </p>

                            <p className="font-semibold capitalize">
                                {suggestion.priority}
                            </p>
                        </div>

                    </div>

                    <h4 className="font-semibold">
                        Recommended Solutions
                    </h4>

                    <ol className="list-decimal list-inside space-y-2 text-sm">
                        {suggestion.steps.map((step, index) => (
                            <li key={index}>{step}</li>
                        ))}
                    </ol>

                    <p className="text-xs text-slate-500">
                        Source: {suggestion.source}.
                        Suggestions may be incorrect.
                        Review before applying.
                    </p>

                    <button
                        type="button"
                        disabled={pending}
                        onClick={applySuggestion}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 disabled:opacity-50"
                    >
                        <CheckCircle size={17} />
                        Apply Suggested Category & Priority
                    </button>

                </div>
            )}

            <label className="block font-medium text-sm">
                Category

                <select
                    disabled={pending || analyzing}
                    value={form.category}
                    onChange={(event) =>
                        setForm({
                            ...form,
                            category: event.target.value
                        })
                    }
                    className="w-full border border-slate-300 rounded-lg p-3 mt-1 capitalize"
                >
                    {["hardware", "software", "network", "account", "other"].map((item) => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </select>
            </label>

            <label className="block font-medium text-sm">
                Priority

                <select
                    disabled={pending || analyzing}
                    value={form.priority}
                    onChange={(event) =>
                        setForm({
                            ...form,
                            priority: event.target.value
                        })
                    }
                    className="w-full border border-slate-300 rounded-lg p-3 mt-1 capitalize"
                >
                    {["low", "medium", "high", "critical"].map((item) => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </select>
            </label>

            <div className="flex gap-3">

                <button
                    type="submit"
                    disabled={pending || analyzing}
                    className="bg-blue-600 text-white px-5 py-3 rounded-lg disabled:opacity-50"
                >
                    {pending ? "Submitting..." : "Submit Ticket"}
                </button>

                <button
                    type="button"
                    disabled={pending}
                    onClick={onCancel}
                    className="border border-slate-300 px-5 py-3 rounded-lg"
                >
                    Cancel
                </button>

            </div>

        </form>
    );
}