# QueryMind — AI Database Assistant
### Flask + Groq API + Modern SaaS UI

---

## Folder Structure

```
querymind_groq/
|
|-- app.py                     Flask entry point
|-- requirements.txt           Python dependencies
|-- .env.example               Environment variable template
|
|-- routes/
|   |-- __init__.py
|   `-- chat.py                /chat SSE endpoint
|
|-- core/
|   |-- __init__.py
|   `-- prompt.py              System prompt builder
|
|-- templates/
|   `-- index.html             Main HTML page
|
`-- static/
    |-- css/
    |   `-- style.css          Light SaaS styles
    `-- js/
        `-- main.js            Frontend logic
```

---

## Quick Start

### Step 1 — Open in VS Code

Unzip the folder, then in VS Code: File -> Open Folder -> select querymind_groq

### Step 2 — Create and activate a virtual environment

Open the terminal in VS Code (Ctrl + backtick)

**Windows:**
```
python -m venv venv
venv\Scripts\activate
```

**Mac / Linux:**
```
python3 -m venv venv
source venv/bin/activate
```

You will see (venv) at the start of your terminal line.

### Step 3 — Install dependencies

```
pip install -r requirements.txt
```

### Step 4 — Set up your environment file (optional)

```
copy .env.example .env
```

Open .env and paste your Groq API key. This is optional — you can also
paste the key directly in the sidebar of the running app.

### Step 5 — Run the server

```
python app.py
```

You will see:
```
  QueryMind is running  ->  http://localhost:5000
```

### Step 6 — Open in browser

Go to http://localhost:5000

Paste your Groq API key in the sidebar if you did not set up .env.

---

## Getting a Groq API Key (Free)

1. Go to https://console.groq.com
2. Sign up or log in
3. Click "API Keys" in the left sidebar
4. Click "Create API Key"
5. Copy the key (starts with gsk_)
6. Paste it into the sidebar of the app

Groq is free with generous rate limits — no credit card required.

---

## Features

- English to SQL and NoSQL generation
- SQL to MongoDB and MongoDB to SQL conversion
- Query optimizer with index recommendations
- Error debugger for broken queries
- Schema designer with visual table cards
- Full conversational memory (context-aware follow-ups)
- Real-time streaming responses via Server-Sent Events

---

## Modes

| Mode            | What it does                                              |
|-----------------|-----------------------------------------------------------|
| Auto Detect     | QueryMind figures out what you need                       |
| SQL Generation  | Plain English to PostgreSQL / MySQL / SQLite              |
| NoSQL / MongoDB | Plain English to MongoDB queries and pipelines            |
| Convert         | Translate SQL to MongoDB or MongoDB to SQL                |
| Query Optimizer | Rewrite slow queries, suggest indexes                     |
| Error Debugger  | Find and fix syntax errors and logic mistakes             |
| Schema Designer | Design tables and collections with relationships          |

---

## Example Prompts

```
Get all customers who placed more than 3 orders in the last 90 days

Convert this to MongoDB: SELECT name, email FROM users WHERE age > 18

Optimize: SELECT * FROM events WHERE user_id = 5 ORDER BY ts DESC LIMIT 20

Fix: SELECT * FORM usrs WEHRE stauts = 'actve'

Design a schema for a university with students, courses, enrollments, and professors

(after generating a query) Now add pagination with 20 results per page
(after generating a query) What indexes should I create for this?
```

---

## Tech Stack

- Backend:  Python 3.10+, Flask 3, Groq Python SDK
- Frontend: Plain HTML + CSS + Vanilla JS (no build step)
- AI Model: LLaMA 3 70B via Groq (llama3-70b-8192)
- Streaming: Server-Sent Events (SSE)
