/* ================================================================
   QueryMind — main.js
   Handles: mode selection, chat state, SSE streaming, response
   rendering, schema visualizer, code copy, UI helpers.
================================================================ */

"use strict";

// ── Constants ────────────────────────────────────────────────────
const MAX_HISTORY = 40;   // max message turns kept in conversation memory

const MODE_LABELS = {
  auto:     "Auto Detect",
  sql:      "SQL Generation",
  nosql:    "NoSQL / MongoDB",
  convert:  "SQL / NoSQL Convert",
  optimize: "Query Optimizer",
  debug:    "Error Debugger",
  schema:   "Schema Designer",
};

const PLACEHOLDERS = {
  auto:     "Describe what you need, or paste a query to convert, optimize or debug...",
  sql:      "Describe the data you want — e.g. 'Get all users who signed up last week'",
  nosql:    "Describe your MongoDB query in plain English...",
  convert:  "Paste a SQL or NoSQL query to convert it to the other format...",
  optimize: "Paste a slow query to analyse and rewrite for better performance...",
  debug:    "Paste your broken query and describe any error you are seeing...",
  schema:   "Describe your database — e.g. 'E-commerce app with users, products, orders'",
};

// Map each output tag to its render config
const SECTIONS = [
  { tag: "SQL_QUERY",         label: "SQL Query",         cls: "sl-sql",    code: "sql",  langLabel: "SQL"      },
  { tag: "NOSQL_QUERY",       label: "NoSQL / MongoDB",   cls: "sl-nosql",  code: "js",   langLabel: "MongoDB"  },
  { tag: "OPTIMIZED",         label: "Optimized Query",   cls: "sl-opt",    code: "sql",  langLabel: "SQL"      },
  { tag: "FIXED",             label: "Fixed Query",       cls: "sl-sql",    code: "sql",  langLabel: "SQL"      },
  { tag: "SCHEMA",            label: "Schema DDL",        cls: "sl-schema", code: "sql",  langLabel: "SQL DDL"  },
  { tag: "EXPLANATION",       label: "Explanation",       cls: "sl-info",   code: null                          },
  { tag: "OPTIMIZATION_TIPS", label: "Performance Tips",  cls: "sl-opt",    code: null                          },
  { tag: "ERRORS_FOUND",      label: "Errors Found",      cls: "sl-debug",  code: null                          },
  { tag: "SCHEMA_TABLES",     label: "Schema Visualizer", cls: "sl-schema", code: "viz"                         },
];

const TYPE_TRACK = {
  SQL_QUERY: "SQL", NOSQL_QUERY: "NoSQL", OPTIMIZED: "Optimized",
  FIXED: "Fixed", SCHEMA: "DDL", SCHEMA_TABLES: "Schema",
};


// ── Application State ────────────────────────────────────────────
const state = {
  mode:         "auto",
  messages:     [],       // [{role, content}, ...]
  totalQueries: 0,
  busy:         false,
};


// ── DOM References ───────────────────────────────────────────────
const messagesEl   = document.getElementById("messages");
const inputEl      = document.getElementById("inputBox");
const sendBtn      = document.getElementById("sendBtn");
const ctxBadge     = document.getElementById("ctxBadge");
const ctxBar       = document.getElementById("ctxBar");
const statCount    = document.getElementById("statCount");
const statMode     = document.getElementById("statMode");
const topbarMode   = document.getElementById("topbarMode");
const modeSelect   = document.getElementById("modeSelect");


// ── Mode Switching ───────────────────────────────────────────────

function setMode(mode) {
  state.mode = mode;

  // Sidebar nav
  document.querySelectorAll(".mode-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  // Topbar dropdown
  if (modeSelect) modeSelect.value = mode;

  // Topbar label
  const label = MODE_LABELS[mode] || mode;
  if (topbarMode) topbarMode.textContent = label;
  if (statMode)   statMode.textContent   = label.split(" ")[0]; // short form

  // Input placeholder
  if (inputEl) inputEl.placeholder = PLACEHOLDERS[mode] || PLACEHOLDERS.auto;
}

// Sidebar nav clicks
document.getElementById("modeNav")?.addEventListener("click", e => {
  const btn = e.target.closest(".mode-item");
  if (btn) setMode(btn.dataset.mode);
});

// Topbar dropdown change
modeSelect?.addEventListener("change", () => setMode(modeSelect.value));


// ── Quick Prompts ────────────────────────────────────────────────
document.querySelectorAll(".quick-btn").forEach(btn => {
  btn.addEventListener("click", () => fillInput(btn.dataset.p));
});

function fillInput(text) {
  if (!inputEl) return;
  inputEl.value = text;
  autoResize(inputEl);
  inputEl.focus();
}


// ── Sidebar Toggle ───────────────────────────────────────────────
document.getElementById("burgerBtn")?.addEventListener("click", () => {
  document.getElementById("sidebar")?.classList.toggle("collapsed");
});


// ── Clear Conversation ───────────────────────────────────────────
document.getElementById("clearBtn")?.addEventListener("click", () => {
  state.messages    = [];
  state.totalQueries = 0;
  updateStats();
  messagesEl.innerHTML = buildWelcomeHTML();
});


// ── Input Handlers ───────────────────────────────────────────────
inputEl?.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

inputEl?.addEventListener("input", () => autoResize(inputEl));

sendBtn?.addEventListener("click", sendMessage);

function autoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 140) + "px";
}


// ── Send Message ─────────────────────────────────────────────────
async function sendMessage() {
  const text   = (inputEl?.value || "").trim();

  if (!text || state.busy) return;

  // Remove welcome screen on first message
  document.getElementById("welcome")?.remove();

  // Render user bubble
  appendUserBubble(text);

  // Add to conversation history
  state.messages.push({ role: "user", content: text });
  trimHistory();
  updateStats();

  inputEl.value = "";
  autoResize(inputEl);

  // Lock UI
  state.busy          = true;
  sendBtn.disabled    = true;

  const typingEl = appendTyping();
  let   fullText = "";

  try {
    const response = await fetch("/chat", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        mode:     state.mode,
        messages: state.messages,
      }),
    });

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }

    // Read the SSE stream
    const reader  = response.body.getReader();
    const decoder = new TextDecoder();
    let   buffer  = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop(); // hold the last incomplete line

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;

        try {
          const obj = JSON.parse(jsonStr);
          if (obj.error) {
            showInlineError(obj.error);
            break;
          }
          if (obj.token) fullText += obj.token;
          if (obj.done)  break;
        } catch {
          // Malformed SSE line — skip silently
        }
      }
    }

  } catch (err) {
    showInlineError("Connection error: " + err.message);
  }

  // Remove typing indicator
  typingEl.remove();

  // Render AI response
  if (fullText) {
    state.messages.push({ role: "assistant", content: fullText });
    trimHistory();
    appendAIBubble(fullText);
    updateStats();
  }

  state.busy       = false;
  sendBtn.disabled = false;
}


// ── History Management ───────────────────────────────────────────
function trimHistory() {
  if (state.messages.length > MAX_HISTORY) {
    state.messages = state.messages.slice(-MAX_HISTORY);
  }
}


// ── Render: User Bubble ──────────────────────────────────────────
function appendUserBubble(text) {
  const div = document.createElement("div");
  div.className = "msg user";
  div.innerHTML = `
    <div class="avatar avatar-user">U</div>
    <div class="bubble bubble-user">${escHtml(text)}</div>
  `;
  messagesEl.appendChild(div);
  scrollToBottom();
}


// ── Render: AI Bubble ────────────────────────────────────────────
function appendAIBubble(raw) {
  const div = document.createElement("div");
  div.className = "msg";

  const bubbleDiv = document.createElement("div");
  bubbleDiv.className = "bubble bubble-ai";
  bubbleDiv.innerHTML = parseResponse(raw);

  div.innerHTML = `<div class="avatar avatar-ai">AI</div>`;
  div.appendChild(bubbleDiv);
  messagesEl.appendChild(div);

  // Apply syntax highlighting to code blocks
  bubbleDiv.querySelectorAll("code[data-highlight]").forEach(el => {
    hljs.highlightElement(el);
  });

  scrollToBottom();
}


// ── Response Parser ──────────────────────────────────────────────
function parseResponse(raw) {
  // Collect all tagged sections with their position in the raw string
  const found = [];

  for (const sec of SECTIONS) {
    const re = new RegExp(`\\[${sec.tag}\\]([\\s\\S]*?)\\[\\/${sec.tag}\\]`, "g");
    let match;
    while ((match = re.exec(raw)) !== null) {
      found.push({
        index:   match.index,
        content: match[1].trim(),
        sec,
      });
    }
  }

  // Fallback: no tags found — render as plain explanation
  if (found.length === 0) {
    return `<div class="expl">${formatText(raw)}</div>`;
  }

  // Sort by position of appearance
  found.sort((a, b) => a.index - b.index);

  let html = "";

  for (const { content, sec } of found) {
    // Section badge
    html += `<span class="sec-label ${sec.cls}">${escHtml(sec.label)}</span>`;

    if (sec.code === "viz") {
      html += renderSchemaViz(content);
      trackQuery("SCHEMA_TABLES");
    } else if (sec.code) {
      html += renderCodeBlock(content, sec.code, sec.langLabel || sec.code.toUpperCase());
      trackQuery(sec.tag);
    } else {
      html += `<div class="expl">${formatText(content)}</div>`;
    }
  }

  return html;
}


// ── Render: Code Block ───────────────────────────────────────────
function renderCodeBlock(code, lang, langLabel) {
  const id = "cb_" + Math.random().toString(36).slice(2);
  return `
    <div class="code-wrap">
      <div class="code-header">
        <span class="code-lang-tag">${escHtml(langLabel)}</span>
        <button class="copy-btn" onclick="copyCode('${id}', this)">Copy</button>
      </div>
      <pre class="hljs-block"><code id="${id}" class="language-${lang}" data-highlight>${escHtml(code)}</code></pre>
    </div>
  `;
}


// ── Render: Schema Visualizer ────────────────────────────────────
function renderSchemaViz(jsonStr) {
  try {
    const tables = JSON.parse(jsonStr);
    if (!Array.isArray(tables)) throw new Error("Expected array");

    let html = `<div class="schema-viz">`;

    for (const table of tables) {
      const name   = escHtml(table.name || "Table");
      const fields = Array.isArray(table.fields) ? table.fields : [];

      html += `
        <div class="sch-table">
          <div class="sch-thead">${name}</div>
      `;

      for (const field of fields) {
        const isPK   = !!field.pk;
        const isFK   = !!field.fk;
        const icon   = isPK ? "PK" : isFK ? "FK" : "";
        const nameCls = isPK ? "f-name is-pk" : isFK ? "f-name is-fk" : "f-name";

        html += `
          <div class="sch-field">
            <span class="f-icon">${icon}</span>
            <span class="${nameCls}">${escHtml(field.name || "")}</span>
            <span class="f-type">${escHtml(field.type || "")}</span>
          </div>
        `;
      }

      html += `</div>`;
    }

    html += `</div>`;
    return html;

  } catch {
    // Fallback: render as raw JSON code block
    return renderCodeBlock(jsonStr, "json", "JSON");
  }
}


// ── Render: Plain Text Formatting ────────────────────────────────
function formatText(text) {
  return escHtml(text)
    // Bold **text**
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    // Inline code `text`
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    // Numbered list items
    .replace(/^\d+\.\s+(.+)/gm, "<div style='margin:3px 0 3px 12px;'>$&</div>")
    // Double newlines
    .replace(/\n\n/g, "<br/><br/>")
    // Single newlines
    .replace(/\n/g, "<br/>");
}


// ── Render: Typing Indicator ──────────────────────────────────────
function appendTyping() {
  const div = document.createElement("div");
  div.className = "typing-row";
  div.innerHTML = `
    <div class="avatar avatar-ai">AI</div>
    <div class="typing-bubble">
      <div class="dot"></div>
      <div class="dot"></div>
      <div class="dot"></div>
    </div>
  `;
  messagesEl.appendChild(div);
  scrollToBottom();
  return div;
}


// ── Render: Inline Error ─────────────────────────────────────────
function showInlineError(msg) {
  document.getElementById("welcome")?.remove();

  const div = document.createElement("div");
  div.className = "msg";
  div.innerHTML = `
    <div class="avatar avatar-ai">AI</div>
    <div class="bubble bubble-ai">
      <span class="sec-label sl-debug">Error</span>
      <div class="error-notice">${escHtml(msg)}</div>
    </div>
  `;
  messagesEl.appendChild(div);
  scrollToBottom();
}


// ── Stats & Context ───────────────────────────────────────────────
function updateStats() {
  const count = state.messages.length;
  if (ctxBadge) ctxBadge.textContent = `${count} turn${count !== 1 ? "s" : ""}`;
  if (ctxBar)   ctxBar.style.width   = Math.min((count / MAX_HISTORY) * 100, 100) + "%";
  if (statCount) statCount.textContent = state.totalQueries;
}

function trackQuery(tag) {
  if (TYPE_TRACK[tag]) {
    state.totalQueries++;
    updateStats();
  }
}


// ── Utility: Copy Code ───────────────────────────────────────────
function copyCode(id, btn) {
  const el = document.getElementById(id);
  if (!el) return;

  navigator.clipboard.writeText(el.textContent).then(() => {
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "Copy";
      btn.classList.remove("copied");
    }, 2000);
  });
}

// Make copyCode globally accessible (called from inline onclick)
window.copyCode = copyCode;


// ── Utility: Escape HTML ─────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g,  "&amp;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;")
    .replace(/"/g,  "&quot;");
}


// ── Utility: Scroll to bottom ────────────────────────────────────
function scrollToBottom() {
  setTimeout(() => {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }, 40);
}


// ── Welcome HTML (used after clear) ──────────────────────────────
function buildWelcomeHTML() {
  return `
    <div class="welcome" id="welcome">
      <div class="welcome-heading">What do you want to query?</div>
      <p class="welcome-sub">
        Describe in plain English, paste a query to convert or debug, or pick a feature card below.
      </p>
      <div class="feature-grid">
        <div class="feature-card" onclick="fillInput('Get all orders placed today with customer name and total amount')">
          <div class="feature-card-icon icon-blue">SQL</div>
          <div class="feature-card-title">English to SQL</div>
          <div class="feature-card-desc">Plain English description to production SQL query</div>
        </div>
        <div class="feature-card" onclick="fillInput('Convert this SQL to MongoDB: SELECT name, email FROM users WHERE active = 1 LIMIT 50')">
          <div class="feature-card-icon icon-purple">CNV</div>
          <div class="feature-card-title">SQL to NoSQL</div>
          <div class="feature-card-desc">Translate between relational and document databases</div>
        </div>
        <div class="feature-card" onclick="fillInput('Optimize: SELECT * FROM logs WHERE user_id = 42 ORDER BY created_at DESC LIMIT 100')">
          <div class="feature-card-icon icon-amber">OPT</div>
          <div class="feature-card-title">Query Optimizer</div>
          <div class="feature-card-desc">Index hints, rewrites and performance analysis</div>
        </div>
        <div class="feature-card" onclick="fillInput('Debug: SELECT * FORM users WEHRE id = 1 AND statos = actve')">
          <div class="feature-card-icon icon-red">DBG</div>
          <div class="feature-card-title">Error Debugger</div>
          <div class="feature-card-desc">Fix syntax errors, typos and logic mistakes</div>
        </div>
        <div class="feature-card" onclick="fillInput('Show schema for a hospital system with patients, doctors, appointments and prescriptions')">
          <div class="feature-card-icon icon-green">SCH</div>
          <div class="feature-card-title">Schema Designer</div>
          <div class="feature-card-desc">Visual table and collection relationship diagrams</div>
        </div>
        <div class="feature-card" onclick="fillInput('Convert: db.users.find({age: {$gt: 18}, active: true}, {name: 1, email: 1})')">
          <div class="feature-card-icon icon-teal">MON</div>
          <div class="feature-card-title">MongoDB to SQL</div>
          <div class="feature-card-desc">Reverse-translate document queries to relational SQL</div>
        </div>
      </div>
    </div>
  `;
}

// Make fillInput globally accessible (called from inline onclick in welcome cards)
window.fillInput = fillInput;


// ── Init ─────────────────────────────────────────────────────────
updateStats();
setMode("auto");
