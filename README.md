# IceBreaker AI (Agentic AI)

Agentic pipeline: Research → Writer → Critic. Exposes a FastAPI backend and a React frontend.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Set minimal env:
#   LLM_API_KEY=<your key>
#   MODEL=groq/llama3-8b-8192   # or any LiteLLM-supported model
#   (optional) configure one email provider block below in .env
```

## Run API

```bash
# Build UI first (one-time or after UI changes)
cd src/front-end && npm install && npm run build && cd -

# Start backend
PYTHONPATH=src uvicorn src.app:app --port 8000
# Open http://localhost:8000/ (UI) or http://localhost:8000/docs (API)
```

## Frontend (UI)

The FastAPI app serves the built UI from `src/front-end/dist/` at `/static` and `index.html` at `/`.

Build the UI once (or after UI changes):

```bash
cd src/front-end
npm install   # first time only
npm run build # outputs to ./dist
```

Visit the app at:

- http://localhost:8000/
- Assets are under http://localhost:8000/static/

If assets don’t update, hard refresh the browser (Cmd+Shift+R).

## Using the UI

1. Open `http://localhost:8000/`.
2. In Home, fill your details:
   - Your Name, Your Company, Your Position
   - Your Email and Your Phone (separate fields)
   - Tone and Call To Action
3. Upload prospects CSV in the dropzone.
4. Choose an action:
   - Preview Emails: generate for the first prospect and show in Batch view
   - Preview All Emails: generate for all prospects
   - Start Automation: run the full flow (generation for all); sending can be enabled later

### CSV format

Minimum columns recommended in your CSV:

```
name,company,role,email
```

Optional columns (if present will be used as context): `industry`, `context`, `value_proposition`.

### Advanced Options

Under “⚙️ Advanced Options” you can configure:

- Research Links: one or more URLs (comma/space/newline separated)
- Include Critic: enable a second-pass critique to refine outputs
- Variants: number of variants to generate
- Email Provider: auto, sendgrid, mailgun, smtp
- Delay Between Sends: throttle sending to respect rate limits

These options are sent to the API for previews and automation.

### Sending Emails

Sending uses your provider credentials from `.env`. For SMTP, set for example:

```
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USERNAME=you@example.com
SMTP_PASSWORD=app_password_or_token
FROM_EMAIL=you@example.com
FROM_NAME=Your Name
```

Then use “Send” per preview or “Send All” in the Batch view. The app will use the selected provider (or Auto) and apply the configured delay between sends.

## Troubleshooting

- UI not updating: run `npm run build` again and hard refresh (Cmd+Shift+R).
- API 400 on links: ensure Research Links are valid full URLs (include http/https).
- SMTP auth errors: verify `.env` values and that your provider allows SMTP/app passwords.


 

## Notes
- Provide valid URLs you are allowed to fetch.
- Ensure `LLM_API_KEY`, `MODEL`, and your chosen email provider variables are set in `.env`.

