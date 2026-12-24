import { useState } from "react";
import axios from "axios";
import Dashboard from "./components/Dashboard";

import {
    Headset,
    Eye,
    EyeOff,
    ArrowRight,
    ShieldCheck,
    Ticket,
    Users
} from "lucide-react";

function App() {

    const [mode, setMode] = useState("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const isRegister = mode === "register";

    const handleSubmit = async (e) => {

        e.preventDefault();

        setLoading(true);
        setError("");
        setMessage("");

        try {

            if (isRegister) {

                await axios.post("/api/auth/register", {
                    name,
                    email,
                    password
                });

                setMessage(
                    "Registration successful. Please sign in."
                );

                setMode("login");
                setName("");
                setPassword("");

            } else {

                const response = await axios.post(
                    "/api/auth/login",
                    {
                        email,
                        password
                    }
                );

                setSession(response.data);
                setPassword("");
            }

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Unable to connect to the server"
            );

        } finally {

            setLoading(false);

        }

    };

    const changeMode = () => {

        setMode(isRegister ? "login" : "register");
        setError("");
        setMessage("");
        setPassword("");
        setShowPassword(false);

    };

    const handleLogout = () => {

        setSession(null);
        setMode("login");
        setName("");
        setEmail("");
        setPassword("");
        setError("");
        setMessage("");
        setShowPassword(false);

    };

    if (session) {

        return (
            <Dashboard
                session={session}
                onLogout={handleLogout}
            />
        );

    }

    return (

        <div className="grid min-h-screen lg:grid-cols-2">

            <section className="hidden flex-col justify-between bg-slate-950 p-14 text-white lg:flex">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-blue-600 p-3">

                        <Headset size={28} />

                    </div>

                    <h1 className="text-2xl font-bold">

                        ResolveDesk

                    </h1>

                </div>

                <div>

                    <h2 className="max-w-lg text-5xl font-bold leading-tight">

                        IT support, simplified.

                    </h2>

                    <p className="mt-5 max-w-md leading-relaxed text-slate-400">

                        Create, track and resolve workplace IT issues from one connected platform.

                    </p>

                    <div className="mt-12 space-y-6">

                        <div className="flex items-center gap-4">

                            <Ticket className="text-blue-400" />

                            <span>
                                Centralized ticket management
                            </span>

                        </div>

                        <div className="flex items-center gap-4">

                            <Users className="text-blue-400" />

                            <span>
                                Team collaboration
                            </span>

                        </div>

                        <div className="flex items-center gap-4">

                            <ShieldCheck className="text-blue-400" />

                            <span>
                                Role-based access control
                            </span>

                        </div>

                    </div>

                </div>

                <p className="text-sm text-slate-500">

                    ResolveDesk — IT Service Management

                </p>

            </section>

            <section className="flex items-center justify-center bg-white px-6 py-12">

                <div className="w-full max-w-md">

                    <Headset
                        className="mb-5 text-blue-600"
                        size={40}
                    />

                    <h2 className="text-3xl font-bold text-slate-900">

                        {isRegister
                            ? "Create your account"
                            : "Welcome back"
                        }

                    </h2>

                    <p className="mb-8 mt-2 text-slate-500">

                        {isRegister
                            ? "Register as an employee to get started."
                            : "Sign in to your ResolveDesk account."
                        }

                    </p>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-6"
                    >

                        {isRegister && (

                            <div>

                                <label
                                    htmlFor="name"
                                    className="mb-2 block text-sm font-medium"
                                >
                                    Full Name
                                </label>

                                <input

                                    id="name"
                                    type="text"
                                    required
                                    value={name}

                                    onChange={e =>
                                        setName(e.target.value)
                                    }

                                    placeholder="Enter full name"
                                    autoComplete="name"

                                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"

                                />

                            </div>
                        )}

                        <div>

                            <label
                                htmlFor="email"
                                className="mb-2 block text-sm font-medium"
                            >
                                Email Address
                            </label>

                            <input

                                id="email"
                                type="email"
                                required
                                value={email}

                                onChange={e =>
                                    setEmail(e.target.value)
                                }

                                placeholder="you@company.com"
                                autoComplete="username"

                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"

                            />

                        </div>

                        <div>

                            <label
                                htmlFor="password"
                                className="mb-2 block text-sm font-medium"
                            >
                                Password
                            </label>

                            <div className="relative">

                                <input

                                    id="password"

                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }

                                    required

                                    minLength={isRegister ? 12 : undefined}

                                    value={password}

                                    onChange={e =>
                                        setPassword(e.target.value)
                                    }

                                    placeholder={
                                        isRegister
                                            ? "At least 12 characters"
                                            : "Enter your password"
                                    }

                                    autoComplete={
                                        isRegister
                                            ? "new-password"
                                            : "current-password"
                                    }

                                    className="w-full rounded-lg border border-slate-300 px-4 py-3 pr-12 outline-none focus:border-blue-600"

                                />

                                <button

                                    type="button"

                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }

                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }

                                    className="absolute right-4 top-3.5 text-slate-500"

                                >

                                    {showPassword
                                        ? <EyeOff size={20} />
                                        : <Eye size={20} />
                                    }

                                </button>

                            </div>

                        </div>

                        {error && (

                            <p
                                role="alert"
                                className="rounded-lg bg-red-50 p-3 text-red-700"
                            >
                                {error}
                            </p>

                        )}

                        {message && (

                            <p
                                role="status"
                                className="rounded-lg bg-green-50 p-3 text-green-700"
                            >
                                {message}
                            </p>

                        )}

                        <button

                            type="submit"
                            disabled={loading}

                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"

                        >

                            {loading
                                ? "Please wait..."
                                : isRegister
                                    ? "Create Account"
                                    : "Sign in"
                            }

                            <ArrowRight size={18} />

                        </button>

                    </form>

                    <div className="mt-6 text-center text-sm text-slate-500">

                        {isRegister
                            ? "Already have an account?"
                            : "Don't have an account?"
                        }

                        <button

                            type="button"
                            disabled={loading}
                            onClick={changeMode}

                            className="ml-2 font-semibold text-blue-600"

                        >

                            {isRegister ? "Sign in" : "Register"}

                        </button>

                    </div>

                </div>

            </section>

        </div>

    );

}

export default App;