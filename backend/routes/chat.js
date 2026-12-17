import { randomUUID } from "node:crypto";
import express from "express";
import Thread from "../models/Thread.js";
import getGeminiAPIResponse from "../utils/geminiAI.js";

const router = express.Router();
const maxMessageLength = 4000;

function validThreadId(threadId) {
    return typeof threadId === "string" && /^[a-zA-Z0-9_ -]{1,128}$/.test(threadId);
}

router.param("threadId", (req, res, next, threadId) => {
    if (!validThreadId(threadId)) {
        return res.status(400).json({ error: "Invalid conversation ID." });
    }
    next();
});

router.get("/threads", async (req, res) => {
    const threads = await Thread.find()
        .select("threadId title -_id")
        .sort({ updatedAt: -1 })
        .lean();
    res.json(threads);
});

router.get("/threads/:threadId", async (req, res) => {
    const thread = await Thread.findOne({ threadId: req.params.threadId });
    if (!thread) {
        return res.status(404).json({ error: "Conversation not found." });
    }
    res.json({ threadId: thread.threadId, title: thread.title, messages: thread.messages });
});

router.delete("/threads/:threadId", async (req, res) => {
    const thread = await Thread.findOneAndDelete({ threadId: req.params.threadId });
    if (!thread) {
        return res.status(404).json({ error: "Conversation not found." });
    }
    res.status(204).end();
});

router.post("/chat", async (req, res) => {
    if (!req.is("application/json")) {
        return res.status(415).json({ error: "Send the message as JSON." });
    }

    const { message, threadId } = req.body || {};
    const content = typeof message === "string" ? message.trim() : "";
    if (!content || content.length > maxMessageLength) {
        return res.status(400).json({ error: "Enter a message between 1 and 4000 characters." });
    }
    if (threadId !== undefined && !validThreadId(threadId)) {
        return res.status(400).json({ error: "Invalid conversation ID." });
    }

    const isNew = threadId === undefined;
    let thread;
    if (isNew) {
        const title = content.replace(/\s+/g, " ");
        thread = new Thread({
            threadId: randomUUID(),
            title: title.length > 50 ? title.slice(0, 49).trimEnd() + "…" : title
        });
    } else {
        thread = await Thread.findOne({ threadId });
        if (!thread) {
            return res.status(404).json({ error: "Conversation not found. Start a new chat." });
        }
    }

    const userMessage = { role: "user", content };
    const recentMessages = thread.messages.slice(-10);
    let reply;
    try {
        reply = await getGeminiAPIResponse([...recentMessages, userMessage]);
    } catch {
        return res.status(502).json({ error: "Gemini could not reply. Please try again." });
    }

    thread.messages.push(userMessage, { role: "assistant", content: reply });
    try {
        await thread.save();
    } catch (error) {
        if (error.name === "VersionError" || error.name === "DocumentNotFoundError") {
            return res.status(409).json({ error: "This conversation changed. Reopen it and try again." });
        }
        throw error;
    }

    res.status(isNew ? 201 : 200).json({
        threadId: thread.threadId,
        title: thread.title,
        messages: thread.messages
    });
});

export default router;
