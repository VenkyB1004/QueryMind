# QueryMind - AI-Powered SQL & NoSQL Database Assistant

**Turn natural language into database queries with AI.**

QueryMind is an AI-powered database assistant that helps developers work with SQL and NoSQL databases through natural language. Built with Flask and the Groq API, it simplifies query generation, database query conversion, optimization, debugging, and schema design through an interactive conversational interface.

Instead of manually writing complex database queries, developers can describe what they want to achieve and let QueryMind assist them.

## Application Preview

[QueryMind Homepage](screenshots/querymind-home.png)

## Features

- **Natural Language to SQL:** Generate SQL queries from plain English instructions.
- **Natural Language to NoSQL:** Generate MongoDB queries and aggregation pipelines.
- **SQL ↔ NoSQL Conversion:** Convert SQL queries into MongoDB equivalents and vice versa.
- **Query Optimization:** Improve query efficiency and receive index recommendations.
- **Query Debugging:** Identify and correct syntax errors and logical mistakes.
- **Schema Designer:** Design database tables and collections with relationships.
- **Conversational Memory:** Maintain context across follow-up questions.
- **Real-Time Responses:** Stream AI-generated responses using Server-Sent Events (SSE).

## Working Modes

| Mode | Description |
|---|---|
| Auto Detect | Automatically identifies the type of database assistance required. |
| SQL Generation | Generates PostgreSQL, MySQL, and SQLite queries from natural language. |
| NoSQL / MongoDB | Generates MongoDB queries and aggregation pipelines. |
| Query Conversion | Converts between SQL and MongoDB query formats. |
| Query Optimizer | Suggests query improvements and database indexes. |
| Error Debugger | Helps identify and fix query errors. |
| Schema Designer | Helps design database tables and collections. |

## Example Prompts

Try describing database requirements in natural language:

**SQL Generation**
> Get all customers who placed more than 3 orders in the last 90 days.

**SQL to MongoDB Conversion**
> Convert this query to MongoDB: SELECT name, email FROM users WHERE age > 18.

**Query Optimization**
> Optimize: SELECT * FROM events WHERE user_id = 5 ORDER BY ts DESC LIMIT 20.

**Query Debugging**
> Fix: SELECT * FORM usrs WEHRE stauts = 'actve'.

**Schema Design**
> Design a schema for a university with students, courses, enrollments, and professors.

**Conversational Follow-ups**
> Now add pagination with 20 results per page.

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, Flask |
| AI Integration | Groq API |
| AI Model | LLaMA model through Groq |
| Frontend | HTML, CSS, JavaScript |
| Response Streaming | Server-Sent Events (SSE) |
| Environment Configuration | Python dotenv |

## Project Structure

```text
QueryMind/
│
├── app.py
├── requirements.txt
├── .env.example
├── .gitignore
│
├── core/
│   ├── __init__.py
│   └── prompt.py
│
├── routes/
│   ├── __init__.py
│   ├── chat.py
│   └── pages.py
│
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── main.js
│
└── templates/
    └── index.html
```

## Installation and Setup

Follow these steps to run QueryMind locally.

### 1. Clone the repository

```bash
git clone https://github.com/VenkyB1004/QueryMind.git
cd QueryMind
```

### 2. Create a virtual environment

**Windows:**

```bash
python -m venv venv
venv\Scripts\activate
```

**Linux / macOS:**

```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root using the example file.

**Windows:**

```bash
copy .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

Open `.env` and add your Groq API key:

```env
GROQ_API_KEY=your_groq_api_key_here

FLASK_ENV=development
FLASK_DEBUG=1
```

Get your API key from the [Groq Console](https://console.groq.com/).

**Important:** Never commit or share your actual API key. Keep your `.env` file private.

### 5. Run the application

```bash
python app.py
```

### 6. Open QueryMind

Visit the following address in your browser:

```text
http://localhost:5000
```

You can now interact with QueryMind through its web interface.

## How It Works

1. The user enters a database-related request in natural language.
2. The Flask backend receives the request.
3. The application processes the request using its prompt-building logic.
4. The Groq API generates an AI-powered response.
5. The response is streamed back to the frontend using Server-Sent Events.
6. The user can continue the conversation with contextual follow-up requests.

## Future Improvements

- Expand database compatibility and query support.
- Improve query validation and generated-query accuracy.
- Enhance database schema understanding.
- Add more advanced query optimization capabilities.
- Improve the overall user experience and interface.

## Contributing

Suggestions, bug reports, and contributions are welcome. Feel free to fork the repository and submit a pull request.

## Author

**Venkatesh Satish Bankar**

GitHub: [@VenkyB1004](https://github.com/VenkyB1004)

---

*QueryMind - Making database queries easier through natural language and AI.*
