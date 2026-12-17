# AI provider setup

1. Open the project root `.env` file and fill one or more of `GROQ_API_KEY`, `GEMINI_API_KEY`, and `NVIDIA_NIM_API_KEY`.
2. Save `.env`, then restart the server with `npm run dev`.
3. Ask a message in the chat. The server attempts providers in this order: Gemini, Groq, NVIDIA NIM. The successful provider is shown under its answer. A 429, invalid key, timeout, or provider error advances to the next configured provider.

The `.env` file is ignored by Git. Keep keys there; never add a `VITE_` prefix or put them in React code. `.env.example` is a safe template. If a provider returns an authentication error, it is skipped for five minutes; the server then continues to the next configured provider. Rate limits, timeouts, and provider errors also trigger fallback for that request. Update a key in `.env` and restart the server to clear the cooldown.

Model names can be changed in `.env` with `GROQ_MODEL`, `GROQ_SEARCH_MODEL`, `GEMINI_MODEL`, and `NVIDIA_NIM_MODEL`. Current defaults are `openai/gpt-oss-120b`, `openai/gpt-oss-120b` (Groq browser search), `gemini-4-hydrogen`, and `qwen/qwen4-35b-a3b`.

## Run modes

- Development: `npm run dev` starts the API on `127.0.0.1:3001` and Vite on `127.0.0.1:5173`.
- Production build and local server: `npm run build`, then `npm start` (serves the UI and API on `127.0.0.1:3001`).

## Local document Q&A

Install the local Python document parsers once with `python -m pip install -r requirements.txt`. The upload route accepts PDF, DOCX, TXT, Markdown, CSV, JSON, and HTML up to 50 MB. PDF text is extracted with `pypdf`; DOCX uses `python-docx`. Up to 2,000,000 extracted characters are retained. Legacy `.doc` files need to be saved as `.docx`. Scanned PDFs without a text layer need OCR first. If Windows cannot find `python`, set `PYTHON_EXECUTABLE` in `.env` to your Python executable path.

The file is parsed locally and is not written to disk by the server. Extracted text stays in the browser's memory for the current session. When you ask about that document, the extracted text and chat history are sent to the configured cloud model so it can answer. If the model says it cannot find an answer in the document, the app asks before searching. Choosing **Search the web** tries Gemini Google Search first and Groq Browser Search if Gemini is unavailable. If both search services fail, NVIDIA NIM can provide a clearly marked answer that is not verified against the current web. Choosing **No, don't search** does not send the question to a provider. The search consent notice discloses the possible providers before sending the question.

The chat stores messages in browser local storage. Document contents are not stored in local storage.
