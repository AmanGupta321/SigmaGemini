import { useContext, useEffect, useRef } from "react";
import { MyContext } from "./MyContext.jsx";
import "./Chat.css";

export default function Chat() {
    const { messages, pendingMessage } = useContext(MyContext);
    const chatEnd = useRef(null);

    useEffect(() => {
        chatEnd.current?.scrollIntoView({ block: "end" });
    }, [messages, pendingMessage]);

    return (
        <div className="chats" aria-label="Conversation">
            {messages.length === 0 && !pendingMessage && <h1>Start a new chat</h1>}
            {messages.map((message) => (
                <div
                    className={message.role === "user" ? "userDiv" : "gptDiv"}
                    key={message._id}
                >
                    <p className={message.role === "user" ? "userMessage" : "gptMessage"}>
                        {message.content}
                    </p>
                </div>
            ))}
            {pendingMessage && (
                <div className="userDiv"><p className="userMessage">{pendingMessage}</p></div>
            )}
            <div ref={chatEnd} />
        </div>
    );
}
