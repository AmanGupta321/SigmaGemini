import { useEffect, useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import ChatWindow from "./ChatWindow.jsx";
import { MyContext } from "./MyContext.jsx";
import "./App.css";

const apiUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8080/api").replace(/\/$/, "");

async function request(path, options) {
    let response;
    try {
        response = await fetch(apiUrl + path, options);
    } catch (error) {
        if (error.name === "AbortError") throw error;
        throw new Error("Could not reach the chat server. Check that it is running.", { cause: error });
    }

    if (response.status === 204) return;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(data?.error || "The server could not complete the request.");
    }
    if (!data) throw new Error("The server returned an unexpected response.");
    return data;
}

export default function App() {
    const [threads, setThreads] = useState([]);
    const [threadId, setThreadId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [prompt, setPrompt] = useState("");
    const [pendingMessage, setPendingMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [historyStatus, setHistoryStatus] = useState("loading");
    const [historyAttempt, setHistoryAttempt] = useState(0);
    const requestInProgress = useRef(false);

    useEffect(() => {
        const controller = new AbortController();
        request("/threads", { signal: controller.signal })
            .then((savedThreads) => {
                setThreads(savedThreads);
                setHistoryStatus("ready");
            })
            .catch(() => {
                if (!controller.signal.aborted) setHistoryStatus("error");
            });
        return () => controller.abort();
    }, [historyAttempt]);

    function retryHistory() {
        setHistoryStatus("loading");
        setHistoryAttempt((attempt) => attempt + 1);
    }

    async function runAction(action) {
        if (requestInProgress.current) return;

        requestInProgress.current = true;
        setBusy(true);
        setError("");
        try {
            await action();
        } catch (error) {
            setError(error.message);
        } finally {
            requestInProgress.current = false;
            setBusy(false);
        }
    }

    function newChat() {
        setThreadId(null);
        setMessages([]);
        setPrompt("");
        setError("");
    }

    function openThread(id) {
        return runAction(async () => {
            const thread = await request(`/threads/${encodeURIComponent(id)}`);
            setThreadId(thread.threadId);
            setMessages(thread.messages);
            if (id !== threadId) setPrompt("");
        });
    }

    function deleteThread(id) {
        return runAction(async () => {
            await request(`/threads/${encodeURIComponent(id)}`, { method: "DELETE" });
            setThreads((current) => current.filter((thread) => thread.threadId !== id));
            if (id === threadId) newChat();
        });
    }

    function sendMessage(event) {
        event.preventDefault();
        const message = prompt.trim();
        if (!message) return;

        return runAction(async () => {
            setPendingMessage(message);
            try {
                const body = { message };
                if (threadId) body.threadId = threadId;

                const thread = await request("/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(body)
                });
                setThreadId(thread.threadId);
                setMessages(thread.messages);
                setThreads((current) => [
                    { threadId: thread.threadId, title: thread.title },
                    ...current.filter((item) => item.threadId !== thread.threadId)
                ]);
                setPrompt("");
            } finally {
                setPendingMessage("");
            }
        });
    }

    const controlsDisabled = busy || historyStatus === "loading";
    const chat = {
        threads, threadId, messages, prompt, setPrompt, pendingMessage, controlsDisabled,
        historyStatus, retryHistory, newChat, openThread, deleteThread, sendMessage, error
    };

    return (
        <MyContext.Provider value={chat}>
            <div className="app">
                <Sidebar />
                <ChatWindow />
            </div>
        </MyContext.Provider>
    );
}
