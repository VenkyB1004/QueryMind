"""
routes/chat.py
--------------
Handles all chat API endpoints.
Streams responses from Groq via Server-Sent Events (SSE).
"""
import json
import os
from flask import Blueprint, render_template, request, Response, stream_with_context
from groq import Groq
from core.prompt import build_system_prompt
from dotenv import load_dotenv

load_dotenv()  

chat_bp = Blueprint("chat", __name__)

@chat_bp.route("/")
def index():
    return render_template("index.html")

@chat_bp.route("/chat", methods=["POST"])
def chat():
    data     = request.get_json(force=True)
    mode     = data.get("mode", "auto")
    messages = data.get("messages", [])

    api_key = os.getenv("GROQ_API_KEY", "").strip()

    if not api_key:
        def err():
            yield 'data: {"error": "GROQ_API_KEY not set in .env file."}\n\n'
        return Response(err(), mimetype="text/event-stream")
    
    def generate():
        try:
            client = Groq(api_key=api_key)

            stream = client.chat.completions.create(
                model="llama-3.1-8b-instant",          # fast, capable Groq model
                messages=[
                    {"role": "system", "content": build_system_prompt(mode)},
                    *messages,
                ],
                max_tokens=2048,
                temperature=0.2,                  # low temp for precise SQL
                stream=True,
            )

            for chunk in stream:
                token = chunk.choices[0].delta.content
                if token:
                    payload = json.dumps({"token": token})
                    yield f"data: {payload}\n\n"

            yield 'data: {"done": true}\n\n'

        except Exception as exc:
            error_msg = str(exc)

            # Provide friendlier messages for common errors
            if "401" in error_msg or "invalid_api_key" in error_msg.lower():
                error_msg = "Invalid Groq API key. Check your key at console.groq.com."
            elif "429" in error_msg:
                error_msg = "Rate limit reached. Wait a moment and try again."
            elif "model" in error_msg.lower():
                error_msg = f"Model error: {error_msg}"

            yield f'data: {json.dumps({"error": error_msg})}\n\n'

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control":    "no-cache",
            "X-Accel-Buffering": "no",          # disable nginx buffering if proxied
        },
    )
