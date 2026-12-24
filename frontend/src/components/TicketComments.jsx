import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { MessageSquare, Send, X, RefreshCw } from "lucide-react";

export default function TicketComments({
    ticket,
    session,
    refreshKey,
    onClose
}) {
    const dialogRef = useRef(null);

    const [comments, setComments] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [sendError, setSendError] = useState("");
    const [reload, setReload] = useState(0);

    const token = session.token;
    const ticketId = ticket._id;

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) dialog.close();
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        setLoading(true);
        setError("");

        axios.get(`/api/comments/${ticketId}`, {
            headers: {
                Authorization: `Bearer ${token}`
            },
            signal: controller.signal
        })
        .then((response) => {
            if (!controller.signal.aborted) {
                setComments(response.data.comments || []);
            }
        })
        .catch((err) => {
            if (!controller.signal.aborted) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load comments"
                );

                if ([401, 403, 404].includes(err.response?.status)) {
                    setComments([]);
                }
            }
        })
        .finally(() => {
            if (!controller.signal.aborted) {
                setLoading(false);
            }
        });

        return () => controller.abort();

    }, [ticketId, token, refreshKey, reload]);

    const sendComment = async (event) => {
        event.preventDefault();

        if (!message.trim() || sending) return;

        setSending(true);
        setSendError("");

        try {
            await axios.post(
                `/api/comments/${ticketId}`,
                { message: message.trim() },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setMessage("");
            setReload((previous) => previous + 1);

        } catch (err) {
            setSendError(
                err.response?.data?.message ||
                "Unable to send comment"
            );
        } finally {
            setSending(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            aria-labelledby="conversation-title"
            className="m-auto w-[95%] max-w-2xl rounded-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
        >
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">

                <div className="flex items-center gap-3">
                    <MessageSquare />

                    <div>
                        <h2 id="conversation-title" className="font-bold text-lg">
                            Ticket Conversation
                        </h2>

                        <p className="text-sm text-slate-300">
                            {ticket.title}
                        </p>
                    </div>
                </div>

                <button
                    onClick={onClose}
                    aria-label="Close conversation"
                    className="p-2 hover:bg-slate-700 rounded-lg"
                >
                    <X size={22} />
                </button>
            </div>

            <div className="p-5 bg-slate-50 min-h-64 max-h-[48vh] overflow-y-auto space-y-4">

                {loading && (
                    <p className="text-sm text-slate-500">
                        Loading conversation...
                    </p>
                )}

                {error && (
                    <p className="text-red-600 text-sm">
                        {error}
                    </p>
                )}

                {!loading && !error && comments.length === 0 && (
                    <p className="text-center text-slate-500 py-10">
                        No comments yet. Start the conversation.
                    </p>
                )}

                {comments.map((comment) => {
                    const ownMessage =
                        String(comment.author?._id) ===
                        String(session.user.id || session.user._id);

                    return (
                        <div key={comment._id} className={`flex ${
                            ownMessage
                                ? "justify-end"
                                : "justify-start"
                        }`}>
                            <div className={`max-w-[85%] rounded-xl p-4 ${
                                ownMessage
                                    ? "bg-blue-600 text-white"
                                    : "bg-white border border-slate-200"
                            }`}>

                                <p className="font-semibold text-sm">
                                    {comment.author?.name || "Unknown user"}
                                    {" · "}
                                    {comment.author?.role || ""}
                                </p>

                                <p className="mt-2 text-sm whitespace-pre-wrap break-words">
                                    {comment.message}
                                </p>

                                <p className="text-xs opacity-70 mt-2">
                                    {new Date(
                                        comment.createdAt
                                    ).toLocaleString()}
                                </p>

                            </div>
                        </div>
                    );
                })}

            </div>

            <form
                onSubmit={sendComment}
                className="p-5 border-t border-slate-200"
            >

                {sendError && (
                    <p className="text-sm text-red-600 mb-2">
                        {sendError}
                    </p>
                )}

                <textarea
                    value={message}
                    maxLength={2000}
                    onChange={(event) =>
                        setMessage(event.target.value)
                    }
                    placeholder="Write your message..."
                    aria-label="Comment message"
                    rows={3}
                    disabled={sending}
                    className="w-full border border-slate-300 rounded-xl p-3"
                />

                <div className="flex items-center justify-between mt-3">

                    <button
                        type="button"
                        onClick={() => setReload((previous) => previous + 1)}
                        aria-label="Refresh comments"
                        className="p-3 border rounded-lg"
                    >
                        <RefreshCw size={18} />
                    </button>

                    <button
                        type="submit"
                        disabled={sending || !message.trim()}
                        className="bg-blue-600 text-white px-5 py-3 rounded-lg flex items-center gap-2 disabled:opacity-50"
                    >
                        <Send size={17} />
                        {sending ? "Sending..." : "Send"}
                    </button>

                </div>

            </form>
        </dialog>
    );
}