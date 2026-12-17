import { useContext } from "react";
import { MyContext } from "./MyContext.jsx";
import logo from "./assets/logo.png";
import "./Sidebar.css";

export default function Sidebar() {
    const {
        threads, threadId, controlsDisabled, historyStatus, retryHistory,
        newChat, openThread, deleteThread
    } = useContext(MyContext);

    return (
        <aside className="sidebar" aria-label="Chat history">
            <button className="newChat" type="button" onClick={newChat} disabled={controlsDisabled}>
                <img src={logo} alt="" className="logo" />
                New Chat
            </button>

            <div className="history">
                {historyStatus === "loading" && <p role="status">Loading chats…</p>}
                {historyStatus === "error" && (
                    <>
                        <p role="alert">Could not load saved chats.</p>
                        <button type="button" onClick={retryHistory} disabled={controlsDisabled}>
                            Retry
                        </button>
                    </>
                )}
                {historyStatus === "ready" && threads.length === 0 && <p>No saved chats yet.</p>}
                <ul>
                    {threads.map((thread) => (
                        <li key={thread.threadId}>
                            <button
                                className="threadTitle"
                                type="button"
                                aria-current={thread.threadId === threadId ? "true" : undefined}
                                title={thread.title}
                                onClick={() => openThread(thread.threadId)}
                                disabled={controlsDisabled}
                            >
                                {thread.title}
                            </button>
                            <button
                                className="deleteChat"
                                type="button"
                                aria-label={`Delete ${thread.title}`}
                                onClick={() => {
                                    if (window.confirm(`Delete “${thread.title}”?`)) {
                                        deleteThread(thread.threadId);
                                    }
                                }}
                                disabled={controlsDisabled}
                            >
                                ×
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="sign">By Apna College ♥</div>
        </aside>
    );
}
