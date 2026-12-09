"""
QueryMind - Flask Entry Point
------------------------------
Run:  python app.py
Open: http://localhost:5000
"""

from flask import Flask
from routes.chat import chat_bp

app = Flask(__name__)

# Register route blueprints
app.register_blueprint(chat_bp)


if __name__ == "__main__":
    print("\n  QueryMind is running  ->  http://localhost:5000\n")
    app.run(debug=True, port=5000, threaded=True)
