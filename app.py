from datetime import datetime
from zoneinfo import ZoneInfo

from flask import Flask, jsonify, request, send_from_directory

from grahalogue.astro import chart
from grahalogue.reader import read

CITIES = {"Delhi": (28.61, 77.21), "Mumbai": (19.08, 72.88), "Bengaluru": (12.97, 77.59), "Kolkata": (22.57, 88.36), "Chennai": (13.08, 80.27),
          "Hyderabad": (17.39, 78.49), "Pune": (18.52, 73.86), "Jaipur": (26.91, 75.79), "Lucknow": (26.85, 80.95), "Ahmedabad": (23.02, 72.57),
          "Chandigarh": (30.73, 76.78), "Patna": (25.59, 85.14), "Bhopal": (23.26, 77.41), "Guwahati": (26.14, 91.74), "Kochi": (9.93, 76.27)}


def create_app():
    app = Flask(__name__, static_folder="static")

    @app.get("/")
    def home():
        return send_from_directory("static", "index.html")

    @app.get("/api/cities")
    def cities():
        return jsonify(sorted(CITIES))

    @app.post("/api/reading")
    def reading():
        """Birth details are used for this request only. Nothing is stored or logged by the app."""
        d = request.get_json(silent=True)
        d = d if isinstance(d, dict) else {}
        try:
            lat, lon = CITIES[d["city"]]
            known = bool(d.get("time"))
            when = datetime.fromisoformat(f"{d['date']}T{d.get('time') or '12:00'}").replace(tzinfo=ZoneInfo("Asia/Kolkata"))
            if not 1900 <= when.year <= 2100:
                raise ValueError
        except (KeyError, ValueError, TypeError):
            return jsonify(error="Send a date (YYYY-MM-DD, 1900 to 2100), an optional time (HH:MM) and a listed city."), 400
        c = chart(when, lat, lon, known)
        return jsonify(chart=c, reading=read(c, str(d.get("question", ""))[:300]))

    return app


if __name__ == "__main__":
    create_app().run(port=5002)
