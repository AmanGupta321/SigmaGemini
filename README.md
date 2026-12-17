# SigmaGemini

SigmaGemini is a simple, single-user AI chat app. Ask questions, continue saved conversations, and come back to your chat history later.

## What it uses

- **React and Vite** for the web app.
- **Node.js and Express** for the API.
- **MongoDB** to save conversations.
- **Google Gemini API** to generate replies.

## Run it locally

You need Node.js 22.12 or newer, npm, MongoDB (local or Atlas), and a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

1. Install dependencies from the project folder:

   ```sh
   npm --prefix backend ci
   npm --prefix Frontend ci
   ```

2. Make local environment files by copying the examples:

   ```sh
   # Windows PowerShell
   Copy-Item backend/.env.example backend/.env
   Copy-Item Frontend/.env.example Frontend/.env
   ```

   On macOS or Linux, use `cp` instead of `Copy-Item`.

3. Configure `backend/.env`:

   | Setting | Required? | What it does |
   | --- | --- | --- |
   | `GEMINI_API_KEY` | Yes | Lets the backend request Gemini replies. |
   | `MONGODB_URI` | Yes | Points to your MongoDB database. The example uses local MongoDB. |
   | `GEMINI_MODEL` | No | Gemini model to use; defaults to `gemini-3.1-flash-lite`. |
   | `PORT` | No | API port; defaults to `8080`. |
   | `FRONTEND_ORIGIN` | No | Frontend address allowed by the API; defaults to `http://127.0.0.1:5173`. |

   `Frontend/.env` has an optional `VITE_API_URL`, which defaults to `http://127.0.0.1:8080/api`. Change it if you run the API on a different port.

4. Start the backend and frontend in separate terminals:

   ```sh
   npm --prefix backend start
   npm --prefix Frontend run dev
   ```

5. Open <http://127.0.0.1:5173>.

The backend connects to MongoDB before it starts listening. For automatic backend restarts while developing, run `npm --prefix backend run dev` instead of `npm --prefix backend start`.

## Using the app

- Start a chat by typing a message and pressing Enter or the send button.
- Choose a saved conversation in the sidebar to continue it.
- Start a new chat or delete an old one from the sidebar.
- Messages are limited to 4,000 characters. Gemini receives up to the 10 most recent saved messages for context.

## API

| Method and path | Description |
| --- | --- |
| `GET /api/threads` | List saved conversations. |
| `GET /api/threads/:threadId` | Get a conversation and its messages. |
| `POST /api/chat` | Send a message. Include `threadId` to continue a conversation; omit it to start one. |
| `DELETE /api/threads/:threadId` | Delete a conversation. |

## Checks

```sh
npm --prefix Frontend run lint
npm --prefix Frontend run build
```

## Keep it private

- Keep API keys and database credentials in your local `.env` files. They are excluded from Git; never commit them.
- Only run this as a local learning project. It has no sign-in or per-user access controls, and its API is restricted to local use.
- Treat the Gemini API key and MongoDB connection string as passwords. If either has been shared, revoke or rotate it.

The `.env.example` files contain placeholders and safe local defaults; replace the Gemini key before starting the backend.
