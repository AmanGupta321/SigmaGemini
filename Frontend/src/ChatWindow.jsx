import { useContext } from "react";
import Chat from "./Chat.jsx";
import { MyContext } from "./MyContext.jsx";
import "./ChatWindow.css";

export default function ChatWindow() {
    const { prompt, setPrompt, pendingMessage, controlsDisabled, sendMessage, error } =
        useContext(MyContext);

    return (
        <main className="chatWindow">
            <div className="navbar"><span>SigmaGPT</span></div>
            <Chat />
            <div className="chatInput">
                {pendingMessage && <p className="info" role="status">Generating reply…</p>}
                {error && <p className="chatError" role="alert">{error}</p>}
                <form className="inputBox" onSubmit={sendMessage}>
                    <input
                        aria-label="Message"
                        placeholder="Ask anything"
                        value={prompt}
                        onChange={(event) => setPrompt(event.target.value)}
                        maxLength={4000}
                        disabled={controlsDisabled}
                    />
                    <button id="submit" type="submit" disabled={controlsDisabled || !prompt.trim()}>
                        Send
                    </button>
                </form>
                <p className="info">SigmaGPT can make mistakes. Check important information.</p>
            </div>
        </main>
    );
}
