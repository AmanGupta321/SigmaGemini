# SigmaGPT interview guide

## 30-second introduction

SigmaGPT is a single-user AI chatbot I built with React, Express, MongoDB, and the Gemini API. A user sends a message from the React interface. The backend sends that message and recent chat history to Gemini, then saves the user message and the reply together in MongoDB. The sidebar lets the user reopen or delete saved chats. I built it to practice how a frontend, a backend, a database, and an external API work together.

## 2-minute explanation

The frontend has a sidebar, a message area, and an input form. React keeps track of the current conversation, the typed message, the sidebar list, and whether an action is running. When I submit the form, the app shows my message and a loading indicator. It disables the chat controls while the request runs.

The browser sends a POST request to Express. The backend trims and checks the message. If I am continuing a conversation, the backend looks it up in MongoDB. It adds the recent history to the Gemini request. The Gemini key stays on the backend. When Gemini returns a usable reply, the backend saves both messages together and returns the updated conversation. A new conversation gets a random ID and a short title made from the first message.

The browser uses the saved response to update the chat and move it to the top of the sidebar. When a request fails, it shows an error and keeps the draft so I can retry. MongoDB stores one document per conversation, so the project can load it again after a refresh.

I developed this project to learn one complete feature across the stack. The scope is local and single-user. The backend listens on my own computer, and the project has no login, streaming, or long-term AI memory.

## Frontend-to-backend workflow

1. On page load, React asks Express for the saved IDs and titles.
2. New Chat clears the selected ID, shown messages, draft, and current error. It creates a blank chat in browser state.
3. Enter and Send both submit the same form. The handler trims the message and starts one request.
4. The browser posts the message as JSON. An existing chat adds its `threadId` to the body.
5. Express checks the browser origin, request type, message length, and ID. Mongoose loads the saved conversation for an existing ID.
6. The backend passes the last 10 saved messages and the new user message to Gemini. It checks the HTTP response and reads the reply text.
7. Mongoose saves the pair in one conversation document. The API returns the saved messages and title.
8. React updates the chat, reorders the sidebar, and clears the draft on success. On failure it clears only the pending display and shows an error, so the draft is still available.
9. Clicking a sidebar title reads the saved conversation. Deleting it calls the DELETE endpoint after confirmation.

## Source files and functions

### Frontend

| File | What to explain |
| --- | --- |
| `Frontend/index.html` | The page title and root element live here. The module script loads React's entry point. |
| `Frontend/src/main.jsx` | `createRoot` mounts the React app. `StrictMode` helps find side-effect problems during development. |
| `Frontend/src/App.jsx` | The top component stores the shared state, runs API requests, and gives its state and actions to the children through context. |
| `Frontend/src/MyContext.jsx` | `createContext(null)` creates the shared channel used by the provider and its children. |
| `Frontend/src/Sidebar.jsx` | Shows New Chat, saved titles, a loading or error message for history, and a delete button for each saved chat. Native confirmation asks before deletion. |
| `Frontend/src/ChatWindow.jsx` | Renders the chat, form, pending indicator, and request errors. The input value comes from React state. |
| `Frontend/src/Chat.jsx` | Maps saved messages to paragraphs, styles the roles, shows the pending user message, and scrolls to the end after updates. |
| `Frontend/src/App.css`, `index.css` | Set the shared dark layout and base styles. |
| `Frontend/src/Chat.css`, `ChatWindow.css`, `Sidebar.css` | Style message bubbles, the input, and the history sidebar. |
| `Frontend/vite.config.js` | Loads the React plugin and uses a fixed local host and port for development and preview. |
| `Frontend/eslint.config.js` | Enables JavaScript, Hooks, and Fast Refresh lint rules and ignores the build folder. |

The functions in `App.jsx` do the following.

- `request` sends a fetch request, handles an empty 204 response, parses JSON when present, and throws readable network or server errors.
- `App` uses state for renderable values and a ref to track requests. Its effect fetches the sidebar data and cancels the request when the effect is cleaned up.
- `retryHistory` shows the loading state and changes the counter so the history effect fetches again.
- `runAction` prevents overlapping actions, clears the old error, runs the action, shows any new error, and unlocks the controls in `finally`.
- `newChat` resets the active chat and draft in the browser.
- `openThread` loads one saved chat. It clears the draft when switching to a different conversation.
- `deleteThread` waits for the API to confirm deletion, removes the sidebar entry, and clears the chat window if the deleted chat was open.
- `sendMessage` prevents normal form navigation, checks the draft, shows the pending message, sends the request, and applies the saved result. It clears the pending message in `finally` whether the request succeeds or fails.

### Backend

| File | What to explain |
| --- | --- |
| `backend/server.js` | Loads environment variables and configures Express. The first middleware limits the host and browser origin and sets responses to avoid caching. CORS sets the browser permission headers. The JSON parser reads request bodies. The router handles API paths. The final middleware returns JSON errors. `startServer` validates configuration, connects Mongoose, initializes the model, and listens on loopback. |
| `backend/models/Thread.js` | Defines one schema for messages and another for conversations. Each message has a role, text, and timestamp. A conversation has a unique `threadId`, a title, an array of messages, and managed creation and update timestamps. |
| `backend/routes/chat.js` | Defines `validThreadId`, shared URL parameter validation, and four handlers. The list handler selects IDs and titles. The read handler finds one conversation. The delete handler finds and removes one conversation. The send handler validates text, loads or prepares the conversation, calls Gemini, saves both messages, and returns the saved result. |
| `backend/utils/geminiAI.js` | `getGeminiAPIResponse` posts the roles and content to Google's compatibility endpoint. It sends the bearer key, sets a 30-second timeout, rejects unsuccessful or empty responses, and returns trimmed reply text. The endpoint uses the Chat Completions format and belongs to Google. |
| `backend/.env.example`, `Frontend/.env.example` | Show the local configuration names and safe example values. |
| Both `package.json` and `package-lock.json` files | The manifests describe commands and dependencies. The lockfiles record exact resolved versions for repeatable installs with `npm ci`. |

## React hooks used

| Hook | Where and why |
| --- | --- |
| `useState` | `App` stores the list, current ID, messages, draft, pending text, busy flag, error, and history status/retry count. Updating state tells React to render again. |
| `useEffect` | `App` loads history after rendering on mount or retry. `Chat` scrolls when saved messages or pending text change. These operations interact with the network or DOM. |
| `useRef` | `App` uses an immediate request lock that does not wait for a re-render. `Chat` points to the scroll target element. Changing `ref.current` does not trigger a render. |
| `useContext` | `Sidebar`, `ChatWindow`, and `Chat` read the value supplied by the provider in `App`. They can share state without passing the same props through several components. |

## REST, JSON, and HTTP

REST uses URLs for resources and methods for actions. A GET reads data, a POST submits data that can create or change it, and a DELETE removes a resource. `/api/threads` is the conversation collection. `/api/threads/:threadId` identifies one conversation. `/api/chat` submits a message for Gemini to answer.

JSON is a text format for data. `JSON.stringify` turns a JavaScript value into JSON text. Express parses the JSON request into `req.body`. In the browser, `response.json()` reads and parses the server's response.

| Status | In SigmaGPT |
| --- | --- |
| `200` | Listed or opened conversations, or added a turn to an existing one. |
| `201` | Created a new conversation after a successful first reply. |
| `204` | Deleted a conversation. There is no body to parse. |
| `400` | The message, conversation ID, or request is invalid. |
| `403` | The request host or browser origin is outside the local app settings. |
| `404` | The conversation or route does not exist. |
| `409` | The conversation changed or disappeared before the reply could be saved. |
| `413` | The JSON request exceeds the body size limit. |
| `415` | The chat request needs supported JSON encoding and content type. |
| `500` | The server or database could not complete the operation. |
| `502` | Gemini failed, timed out, or returned no usable text. |

A promise represents an asynchronous result. An `async` function returns a promise. `await` waits inside that function for a result or rejection. `try` and `catch` handle rejections, while `finally` runs cleanup after success or failure. Fetch rejects on network failures. A response with an HTTP error still arrives, so the code checks `response.ok`.

Middleware runs in order. It can respond or call `next()` to continue. CORS tells a browser which origin can read API responses. An origin contains the protocol, hostname, and port. The server also checks the incoming origin and listens on loopback. CORS alone does not prove who is making a request.

Environment variables hold settings outside the code. `dotenv` loads the backend's local `.env` into `process.env`. Vite makes `VITE_API_URL` available through `import.meta.env`. The API key and database URI belong on the backend.

## MongoDB, CRUD, and Gemini context

MongoDB stores JSON-like documents. A Mongoose schema describes how the data is shaped. A model connects that schema to a collection and provides query and save methods. Messages are embedded because the app usually opens them as part of their conversation.

- **Create** uses `new Thread` and `save` after Gemini replies.
- **Read** uses `find` for sidebar summaries and `findOne` for one chat.
- **Update** uses `push` to add a user and an assistant message, then `save`.
- **Delete** uses `findOneAndDelete` with the conversation ID.

The conversation's version lets Mongoose refuse a stale save. This protects a chat if two browser tabs try to add turns with the same stored version. The browser request lock protects one tab from submitting an overlapping action.

The backend reads up to the last 10 saved messages in order. Each is a `user` or `assistant` message. It adds the current user message at the end. Gemini can use those messages to understand a follow-up such as “What did I say my name was?” Older turns stay in MongoDB and remain visible in the chat.

## Direct dependencies

| Package | Purpose |
| --- | --- |
| `react` | Components, hooks, context, and rendering logic. |
| `react-dom` | Mounts React in the browser DOM. |
| `vite` | Runs the frontend dev server and builds the frontend. |
| `@vitejs/plugin-react` | Enables React JSX processing and development refresh. |
| `eslint` | Checks JavaScript and JSX against lint rules. |
| `@eslint/js` | Provides ESLint's recommended JavaScript rule set. |
| `eslint-plugin-react-hooks` | Checks React Hooks rules and common React issues. |
| `eslint-plugin-react-refresh` | Checks module exports for Vite's React Fast Refresh. |
| `globals` | Tells ESLint about browser names such as `window`. |
| `express` | Runs the HTTP server, router, middleware, and response handling. |
| `mongoose` | Connects to MongoDB and maps conversation documents to JavaScript models. |
| `cors` | Sets the response headers the browser needs for the configured frontend origin. |
| `dotenv` | Loads the backend's local environment file. |

The backend's development command uses Node.js `--watch` to restart after source edits.

## Interview questions and short answers

1. **What problem does the project solve?** It lets someone ask questions and come back to past chats.
2. **What does the browser own?** The chat layout, current draft, selected chat, and request feedback.
3. **What does Express own?** Request validation, MongoDB queries, and calls to Gemini.
4. **What does MongoDB store?** A document per conversation with its title and messages.
5. **Why use React state for the input?** The field follows React state, so the UI can clear it after success and keep it after failure.
6. **Why do Enter and clicking Send share one handler?** Both submit the same form.
7. **How does the sidebar load?** A React effect fetches conversation summaries on page load or retry.
8. **What does a summary contain?** A conversation ID and title.
9. **Why fetch summaries first?** The sidebar needs titles. The full messages can load when a chat opens.
10. **How does New Chat work?** It clears the active conversation and draft. A saved record is created after a successful first reply.
11. **How do you generate IDs?** The backend uses Node's `randomUUID` for new conversations.
12. **How do you generate titles?** The backend trims the first message, collapses whitespace, and shortens it to 50 characters including an ellipsis if needed.
13. **Where does the Gemini key live?** In the backend environment, outside the browser bundle.
14. **Which service handles completion requests?** Google's Gemini API via its OpenAI-compatible request format.
15. **How does Gemini receive context?** The backend sends up to 10 prior messages and the current prompt.
16. **What does a message role mean?** It shows whether the text came from the user or the assistant.
17. **Why use a short context window?** It keeps each Gemini request smaller and gives the model recent details for follow-ups.
18. **What happens when Gemini fails?** The API returns 502. The app shows an error and keeps the draft.
19. **When does a turn get saved?** After Gemini returns usable text. Both messages go into one save operation.
20. **How is duplicate clicking handled?** A ref locks the action immediately and the UI disables its controls during the request.
21. **What happens if two tabs update a chat together?** Mongoose can reject the stale save. The user can reopen the conversation and retry.
22. **How are empty messages handled?** The UI prevents submission and the API independently checks the trimmed message.
23. **Why check input in both places?** Browser checks help users. Backend checks protect the API from invalid direct requests.
24. **How is an existing chat opened?** The frontend sends GET with its ID and displays the messages from the response.
25. **What happens when the open chat is deleted?** The UI removes its sidebar entry and opens a blank chat.
26. **Why does deletion return 204?** The operation succeeded and has no response body.
27. **When does the server start accepting requests?** After the database connection and model initialization succeed.
28. **What is a schema?** It defines the fields and rules for a stored document.
29. **What is middleware?** Code that runs during request handling, such as the origin check or JSON parser.
30. **What is the difference between a network failure and an HTTP error?** A network failure rejects fetch. An HTTP error returns a response with an unsuccessful status code.
31. **Why use `finally`?** Loading and pending state must clear after either success or failure.
32. **Why use a ref for the request lock?** It can change immediately without waiting for React to render.
33. **Why abort the history request?** Its result is no longer needed when the effect is cleaned up.
34. **What does CORS do?** It permits the configured browser origin to access responses across ports.
35. **Why keep the API on loopback?** The API has no login or per-user authorization, so it is intended for the same computer.
36. **What happens when the chat is very long?** MongoDB holds the saved history within its document limit. Gemini still gets only the recent context window.
37. **How is the sidebar sorted?** MongoDB sorts by `updatedAt`. After a successful send, the frontend also moves that chat to the top.
38. **What is the purpose of the lockfile?** It makes clean installs use the same resolved dependency versions.

## Challenges and solutions

| Challenge | Solution |
| --- | --- |
| The sidebar originally had sample rows. | Read only IDs and titles from MongoDB. Fetch full messages when opening a chat. |
| Sending updated the UI indirectly through an effect. | Apply the saved result in the submit handler. Use effects for loading history and scrolling. |
| Fast submissions or chat switching could mix UI state. | Lock actions with a ref and disable the controls while an action runs. |
| Gemini originally received only the newest message. | Pull the recent messages from the saved thread and send roles and text with the prompt. |
| A failed reply could be hard to retry. | Show an error, remove the pending preview, and keep the input draft. |
| Local credentials could leak through sample files. | Keep secrets in an ignored backend environment file and use safe examples in Git. |

## Limitations and possible future improvements

The app assumes one local user. Replies are plain text and arrive all at once. The sidebar has no paging, the context window is fixed, and no automatic deduplication exists across a lost response and a later retry. For a future public version, add authentication, conversation ownership, rate limits, and deployment security first. Pagination and streaming are possible additions if the project grows.
