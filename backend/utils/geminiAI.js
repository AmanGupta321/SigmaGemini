export default async function getGeminiAPIResponse(messages) {
    const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.GEMINI_API_KEY}`
            },
            body: JSON.stringify({
                model: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite",
                messages: messages.map(({ role, content }) => ({ role, content }))
            }),
            signal: AbortSignal.timeout(30000)
        }
    );

    if (!response.ok) {
        throw new Error("Gemini request failed.");
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
        throw new Error("Gemini returned an empty reply.");
    }

    return reply.trim();
}
