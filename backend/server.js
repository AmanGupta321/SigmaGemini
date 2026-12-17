import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import Thread from "./models/Thread.js";
import chatRoutes from "./routes/chat.js";

const app = express();
const host = "127.0.0.1";
const port = Number(process.env.PORT || 8080);
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5173";

app.disable("x-powered-by");
app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    const localHost = req.hostname === host || req.hostname === "localhost";
    if (!localHost || (req.headers.origin && req.headers.origin !== frontendOrigin)) {
        return res.status(403).json({ error: "Only the local app can access this API." });
    }
    next();
});
app.use(cors({ origin: frontendOrigin }));
app.use(express.json({ limit: "32kb" }));
app.use("/api", chatRoutes);

app.use((req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
});

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error.status === 413) {
        return res.status(413).json({ error: "Request is too large." });
    }
    if (error.status === 400) {
        return res.status(400).json({ error: "Invalid request." });
    }
    if (error.status === 415) {
        return res.status(415).json({ error: "Send UTF-8 JSON." });
    }

    console.error("An API request failed.");
    res.status(500).json({ error: "The server could not complete the request." });
});

async function startServer() {
    if (!process.env.MONGODB_URI?.trim() || !process.env.GEMINI_API_KEY?.trim()) {
        console.error("Set MONGODB_URI and GEMINI_API_KEY in backend/.env.");
        process.exitCode = 1;
        return;
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        console.error("PORT must be an integer between 1 and 65535.");
        process.exitCode = 1;
        return;
    }

    try {
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
        await Thread.init();
        console.log("Connected to MongoDB.");
    } catch (error) {
        if (error.syscall === "querySrv" || error.syscall === "queryTxt") {
            console.error("MongoDB DNS lookup failed. Check that the Atlas cluster is active and the URI is current. If DNS still fails, try Atlas's standard mongodb:// connection string.");
        } else {
            console.error("MongoDB startup failed. Check the connection settings and database access.");
        }
        await mongoose.disconnect();
        process.exitCode = 1;
        return;
    }

    app.listen(port, host, async (error) => {
        if (error) {
            console.error("The API could not listen on the configured port.");
            await mongoose.disconnect();
            process.exitCode = 1;
            return;
        }
        console.log(`SigmaGPT API running at http://${host}:${port}`);
    });
}

startServer();
