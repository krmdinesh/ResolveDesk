import { useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";

import TicketComments from "./TicketComments";
import TicketForm from "./TicketForm";

import {
    Headset,
    LayoutDashboard,
    Ticket,
    BarChart3,
    LogOut,
    Clock,
    CheckCircle,
    Plus,
    RefreshCw,
    Search,
    Bell,
    Wifi,
    WifiOff,
    MessageSquare
} from "lucide-react";

const formatText = (value = "") =>
    String(value)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

function ChartPanel({ title, data = [], total, color }) {
    return (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold mb-5">{title}</h3>

            {data.length === 0 && (
                <p className="text-sm text-slate-400">
                    No data available
                </p>
            )}

            {data.map((item) => (
                <div key={item._id} className="mb-4">
                    <div className="flex justify-between text-sm mb-2">
                        <span>{formatText(item._id)}</span>
                        <span>{item.count}</span>
                    </div>

                    <div className="bg-slate-100 rounded-full h-2">
                        <div
                            className="h-2 rounded-full"
                            style={{
                                backgroundColor: color,
                                width: `${total ? item.count / total * 100 : 0}%`
                            }}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function Dashboard({ session, onLogout }) {
    const { user, token } = session;

    const [page, setPage] = useState("overview");
    const [tickets, setTickets] = useState([]);
    const [engineers, setEngineers] = useState([]);

    const [analytics, setAnalytics] = useState({
        total: 0,
        status: [],
        category: [],
        priority: []
    });

    const [selected, setSelected] = useState({});
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [loading, setLoading] = useState(true);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [loadError, setLoadError] = useState("");
    const [message, setMessage] = useState("");
    const [notification, setNotification] = useState("");
    const [connected, setConnected] = useState(false);
    const [activeTicket, setActiveTicket] = useState(null);
    const [commentsRefresh, setCommentsRefresh] = useState(0);

    useEffect(() => {
        const socket = io({
            auth: { token },
            autoConnect: false
        });

        socket.on("connect", () => {
            setConnected(true);
            setRefreshKey((p) => p + 1);
            setCommentsRefresh((p) => p + 1);
        });

        socket.on("disconnect", () => setConnected(false));

        socket.on("connect_error", () => setConnected(false));

        socket.on("ticket:updated", () => {
            setNotification("Ticket information updated");
            setRefreshKey((p) => p + 1);
        });

        socket.on("ticket:comment", () => {
            setNotification("New message in a ticket conversation");
            setCommentsRefresh((p) => p + 1);
        });

        socket.connect();

        return () => {
            socket.removeAllListeners();
            socket.disconnect();
        };

    }, [token]);

    useEffect(() => {
        const controller = new AbortController();

        const loadData = async () => {
            setLoading(true);
            setLoadError("");

            const options = {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                signal: controller.signal
            };

            try {
                const requests = [
                    axios.get("/api/tickets", options),
                    axios.get("/api/analytics", options)
                ];

                if (user.role === "admin") {
                    requests.push(
                        axios.get("/api/tickets/engineers", options)
                    );
                }

                const results = await Promise.all(requests);

                if (controller.signal.aborted) return;

                setTickets(results[0].data.tickets || []);
                setAnalytics(results[1].data);

                if (results[2]) {
                    setEngineers(
                        results[2].data.engineers || []
                    );
                }

            } catch (err) {
                if (!controller.signal.aborted) {
                    setLoadError(
                        err.response?.data?.message ||
                        "Unable to load dashboard"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadData();

        return () => controller.abort();

    }, [token, user.role, refreshKey]);

    const refresh = () => setRefreshKey((p) => p + 1);

    const options = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    const performAction = async (action) => {
        setPending(true);
        setError("");
        setMessage("");

        try {
            const response = await action();

            setMessage(
                response.data.message ||
                "Operation completed successfully"
            );

            refresh();
            return true;

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Something went wrong"
            );

            return false;

        } finally {
            setPending(false);
        }
    };

    const createTicket = async (form) => {
        const success = await performAction(() =>
            axios.post("/api/tickets", form, options)
        );

        if (success) {
            setShowForm(false);
        }
    };

    const assignTicket = (id) => {
        if (!selected[id]) return;

        return performAction(() =>
            axios.patch(
                `/api/tickets/${id}/assign`,
                { engineerId: selected[id] },
                options
            )
        );
    };

    const updateStatus = (id, status) =>
        performAction(() =>
            axios.patch(
                `/api/tickets/${id}/status`,
                { status },
                options
            )
        );

    const count = (status) =>
        analytics.status?.find(
            (item) => item._id === status
        )?.count || 0;

    const stats = [
        {
            label: "Total Tickets",
            value: analytics.total,
            icon: Ticket
        },
        {
            label: "Open & Assigned",
            value: count("open") + count("assigned"),
            icon: Clock
        },
        {
            label: "In Progress",
            value: count("in_progress"),
            icon: RefreshCw
        },
        {
            label: "Resolved & Closed",
            value: count("resolved") + count("closed"),
            icon: CheckCircle
        }
    ];

    const navigation = [
        {
            name: "Overview",
            value: "overview",
            icon: LayoutDashboard
        },
        {
            name: "Tickets",
            value: "tickets",
            icon: Ticket
        },
        {
            name: "Analytics",
            value: "analytics",
            icon: BarChart3
        }
    ];

    const filteredTickets = tickets.filter((ticket) =>
        [
            ticket.title,
            ticket.category,
            ticket.status,
            ticket.priority
        ].some((value) =>
            formatText(value)
                .toLowerCase()
                .includes(search.toLowerCase())
        )
    );

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900">

            <header className="bg-slate-950 text-white px-6 py-4 flex flex-wrap justify-between items-center gap-4">

                <div className="flex items-center gap-3">
                    <Headset className="text-blue-400" />
                    <h1 className="text-xl font-bold">ResolveDesk</h1>
                </div>

                <div className="flex items-center gap-4">

                    <div className={`flex items-center gap-2 text-sm ${
                        connected
                            ? "text-green-400"
                            : "text-slate-400"
                    }`}>
                        {connected
                            ? <Wifi size={16} />
                            : <WifiOff size={16} />
                        }

                        {connected
                            ? "Live Connected"
                            : "Live Offline"
                        }
                    </div>

                    <div className="text-right">
                        <p>{user.name}</p>
                        <p className="text-sm text-slate-400">
                            {formatText(user.role)}
                        </p>
                    </div>

                    <button
                        onClick={onLogout}
                        aria-label="Logout"
                        className="bg-slate-800 p-3 rounded-lg"
                    >
                        <LogOut size={18} />
                    </button>

                </div>
            </header>

            <div className="flex flex-col md:flex-row min-h-[90vh]">

                <aside className="w-full md:w-60 bg-slate-900 text-white p-5">

                    <nav className="flex flex-wrap md:flex-col gap-2">

                        {navigation.map((item) => {
                            const Icon = item.icon;

                            return (
                                <button
                                    key={item.value}
                                    onClick={() => setPage(item.value)}
                                    className={`flex items-center gap-3 p-3 rounded-lg ${
                                        page === item.value
                                            ? "bg-blue-600"
                                            : "text-slate-300 hover:bg-slate-800"
                                    }`}
                                >
                                    <Icon size={19} />
                                    {item.name}
                                </button>
                            );
                        })}

                    </nav>
                </aside>

                <main className="flex-1 min-w-0 p-5 md:p-8">

                    <div className="flex flex-wrap justify-between items-center gap-4 mb-7">

                        <div>
                            <h2 className="text-3xl font-bold">
                                {page === "overview"
                                    ? `${formatText(user.role)} Dashboard`
                                    : formatText(page)}
                            </h2>

                            <p className="text-slate-500 mt-1">
                                Welcome, {user.name}
                            </p>
                        </div>

                        {user.role === "employee" && (
                            <button
                                onClick={() => {
                                    setPage("tickets");
                                    setShowForm(true);
                                }}
                                className="bg-blue-600 text-white px-5 py-3 rounded-lg flex items-center gap-2"
                            >
                                <Plus size={18} />
                                Create Ticket
                            </button>
                        )}

                    </div>

                    {notification && (
                        <div className="bg-blue-50 border border-blue-200 text-blue-700 p-4 rounded-lg mb-4 flex justify-between items-center">
                            <span className="flex items-center gap-2">
                                <Bell size={18} />
                                {notification}
                            </span>

                            <button
                                aria-label="Dismiss notification"
                                onClick={() => setNotification("")}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {(error || loadError) && (
                        <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">
                            {error || loadError}
                        </div>
                    )}

                    {message && (
                        <div className="bg-green-100 text-green-700 p-3 rounded-lg mb-4">
                            {message}
                        </div>
                    )}

                    {page === "overview" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">

                            {stats.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <div
                                        key={item.label}
                                        className="bg-white rounded-xl border border-slate-200 p-5"
                                    >
                                        <Icon className="text-blue-600 mb-3" />

                                        <p className="text-sm text-slate-500">
                                            {item.label}
                                        </p>

                                        <h3 className="text-3xl font-bold mt-2">
                                            {item.value}
                                        </h3>
                                    </div>
                                );
                            })}

                        </div>
                    )}

                    {(page === "overview" || page === "analytics") && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-7">

                            <ChartPanel
                                title="Ticket Status"
                                data={analytics.status}
                                total={analytics.total}
                                color="#2563eb"
                            />

                            <ChartPanel
                                title="Ticket Category"
                                data={analytics.category}
                                total={analytics.total}
                                color="#7c3aed"
                            />

                            <ChartPanel
                                title="Ticket Priority"
                                data={analytics.priority}
                                total={analytics.total}
                                color="#f59e0b"
                            />

                        </div>
                    )}

                    {showForm &&
                        user.role === "employee" &&
                        page === "tickets" && (

                        <TicketForm
                            session={session}
                            onCreate={createTicket}
                            onCancel={() => setShowForm(false)}
                            pending={pending}
                        />

                    )}

                    {(page === "overview" || page === "tickets") && (

                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">

                            <div className="flex flex-wrap justify-between items-center gap-3 p-5">

                                <div>
                                    <h2 className="text-xl font-semibold">Tickets</h2>

                                    <p className="text-sm text-slate-500">
                                        {filteredTickets.length} tickets
                                        {loading ? " · Updating..." : ""}
                                    </p>
                                </div>

                                <div className="flex items-center gap-3">

                                    <div className="flex items-center border rounded-lg px-3">
                                        <Search size={17} />

                                        <input
                                            placeholder="Search tickets..."
                                            value={search}
                                            onChange={(e) =>
                                                setSearch(e.target.value)
                                            }
                                            className="p-2 outline-none w-36"
                                        />
                                    </div>

                                    <button
                                        onClick={refresh}
                                        aria-label="Refresh"
                                        className="border rounded-lg p-3"
                                    >
                                        <RefreshCw size={18} />
                                    </button>

                                </div>

                            </div>

                            <div className="overflow-x-auto">

                                <table className="w-full text-sm text-left">

                                    <thead className="bg-slate-50 text-slate-600">
                                        <tr>
                                            <th className="p-4">Ticket</th>
                                            <th className="p-4">Category</th>
                                            <th className="p-4">Priority</th>
                                            <th className="p-4">Status</th>
                                            <th className="p-4">Conversation</th>
                                            <th className="p-4">Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {filteredTickets.map((ticket) => (
                                            <tr
                                                key={ticket._id}
                                                className="border-t border-slate-100"
                                            >

                                                <td className="p-4">
                                                    <p className="font-medium">
                                                        {ticket.title}
                                                    </p>

                                                    <p className="text-xs text-slate-500 mt-1">
                                                        {ticket.description}
                                                    </p>
                                                </td>

                                                <td className="p-4">
                                                    {formatText(ticket.category)}
                                                </td>

                                                <td className="p-4">
                                                    {formatText(ticket.priority)}
                                                </td>

                                                <td className="p-4">
                                                    <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full whitespace-nowrap">
                                                        {formatText(ticket.status)}
                                                    </span>
                                                </td>

                                                <td className="p-4">
                                                    <button
                                                        onClick={() =>
                                                            setActiveTicket(ticket)
                                                        }
                                                        className="flex items-center gap-2 border border-blue-200 text-blue-600 px-3 py-2 rounded-lg hover:bg-blue-50"
                                                    >
                                                        <MessageSquare size={16} />
                                                        Chat
                                                    </button>
                                                </td>

                                                <td className="p-4">

                                                    {user.role === "admin" && ticket.status === "open" && (
                                                        <div className="flex gap-2">

                                                            <select
                                                                value={selected[ticket._id] || ""}
                                                                onChange={(e) =>
                                                                    setSelected({
                                                                        ...selected,
                                                                        [ticket._id]: e.target.value
                                                                    })
                                                                }
                                                                className="border rounded-lg p-2"
                                                            >
                                                                <option value="">
                                                                    Select Engineer
                                                                </option>

                                                                {engineers.map((engineer) => (
                                                                    <option
                                                                        key={engineer._id}
                                                                        value={engineer._id}
                                                                    >
                                                                        {engineer.name}
                                                                    </option>
                                                                ))}

                                                            </select>

                                                            <button
                                                                disabled={pending || !selected[ticket._id]}
                                                                onClick={() =>
                                                                    assignTicket(ticket._id)
                                                                }
                                                                className="bg-blue-600 text-white px-3 py-2 rounded-lg disabled:opacity-50"
                                                            >
                                                                Assign
                                                            </button>
                                                        </div>
                                                    )}

                                                    {user.role === "engineer" && ticket.status === "assigned" && (
                                                        <button
                                                            disabled={pending}
                                                            onClick={() =>
                                                                updateStatus(ticket._id, "in_progress")
                                                            }
                                                            className="bg-blue-600 text-white px-3 py-2 rounded-lg"
                                                        >
                                                            Start Work
                                                        </button>
                                                    )}

                                                    {user.role === "engineer" && ticket.status === "in_progress" && (
                                                        <button
                                                            disabled={pending}
                                                            onClick={() =>
                                                                updateStatus(ticket._id, "resolved")
                                                            }
                                                            className="bg-green-600 text-white px-3 py-2 rounded-lg"
                                                        >
                                                            Resolve
                                                        </button>
                                                    )}

                                                    {user.role === "employee" && ticket.status === "resolved" && (
                                                        <button
                                                            disabled={pending}
                                                            onClick={() =>
                                                                updateStatus(ticket._id, "closed")
                                                            }
                                                            className="bg-slate-900 text-white px-3 py-2 rounded-lg"
                                                        >
                                                            Close Ticket
                                                        </button>
                                                    )}

                                                </td>
                                            </tr>
                                        ))}

                                        {!loading && filteredTickets.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="p-8 text-center text-slate-500">
                                                    No tickets found
                                                </td>
                                            </tr>
                                        )}

                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                </main>
            </div>

            {activeTicket && (
                <TicketComments
                    key={activeTicket._id}
                    ticket={activeTicket}
                    session={session}
                    refreshKey={commentsRefresh}
                    onClose={() => setActiveTicket(null)}
                />
            )}

        </div>
    );
}