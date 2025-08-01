from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import sqlite3
import pandas as pd
import datetime
import os

app = Flask(__name__)
CORS(app)  # Allow frontend to connect

DB_PATH = os.path.join(os.path.dirname(__file__), "workshop_watch.db")

# --------- Helper functions ---------
def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def row_to_dict(row):
    return {key: row[key] for key in row.keys()}

# --------- 1. LIVE STATUS ---------
@app.route("/api/latest", methods=["GET"])
def get_latest_readings():
    conn = get_db_connection()
    machines = ['3d_printer', 'cnc_mill', 'air_compressor']
    sensor_types = ['temperature', 'vibration', 'current']
    results = []

    for machine in machines:
        latest_data = {}
        latest_data['machine_id'] = machine
        latest_data['sensors'] = {}
        for sensor in sensor_types:
            query = f"""
                SELECT * FROM sensor_data
                WHERE machine_id = ? AND sensor_type = ?
                ORDER BY timestamp DESC LIMIT 1
            """
            row = conn.execute(query, (machine, sensor)).fetchone()
            if row:
                latest_data['sensors'][sensor] = row_to_dict(row)
        results.append(latest_data)

    conn.close()
    return jsonify(results)

# --------- 2. HISTORICAL CHART ---------
@app.route("/api/historical", methods=["GET"])
def get_historical_data():
    machine = request.args.get("machine_id")
    sensor_type = request.args.get("sensor_type")
    time_range = request.args.get("range", "1h")  # default 1 hour

    now = datetime.datetime.utcnow()
    if time_range == "1h":
        past = now - datetime.timedelta(hours=1)
    elif time_range == "6h":
        past = now - datetime.timedelta(hours=6)
    elif time_range == "24h":
        past = now - datetime.timedelta(hours=24)
    else:
        past = now - datetime.timedelta(hours=1)

    conn = get_db_connection()
    query = """
        SELECT timestamp, sensor_value FROM sensor_data
        WHERE machine_id = ? AND sensor_type = ?
        AND datetime(timestamp) >= ?
        ORDER BY timestamp ASC
    """
    rows = conn.execute(query, (machine, sensor_type, past.isoformat())).fetchall()
    conn.close()

    return jsonify([{"timestamp": row["timestamp"], "value": row["sensor_value"]} for row in rows])

# --------- 3. ALERTS TABLE ---------
@app.route("/api/alerts", methods=["GET"])
def get_alerts():
    machine = request.args.get("machine_id", None)
    sensor = request.args.get("sensor_type", None)

    conn = get_db_connection()
    base_query = "SELECT * FROM sensor_data WHERE alert_triggered = 1"
    filters = []
    params = []

    if machine:
        filters.append("machine_id = ?")
        params.append(machine)
    if sensor:
        filters.append("sensor_type = ?")
        params.append(sensor)

    if filters:
        base_query += " AND " + " AND ".join(filters)

    base_query += " ORDER BY timestamp DESC LIMIT 50"

    rows = conn.execute(base_query, tuple(params)).fetchall()
    conn.close()

    return jsonify([row_to_dict(row) for row in rows])

# --------- 4. PREDICTION (Mocked) ---------
@app.route("/api/predict", methods=["GET"])
def predict_time_to_critical():
    machine = request.args.get("machine_id")
    sensor = request.args.get("sensor_type")

    # You may implement ML here, for now we mock prediction
    return jsonify({
        "machine_id": machine,
        "sensor_type": sensor,
        "time_to_critical_minutes": 149
    })

# --------- 5. MAINTENANCE NOTES ---------
@app.route("/api/maintenance", methods=["GET", "POST"])
def maintenance_notes():
    conn = get_db_connection()

    if request.method == "GET":
        query = """
            SELECT timestamp, machine_id, maintenance_note
            FROM sensor_data
            WHERE maintenance_note IS NOT NULL AND maintenance_note != ''
            ORDER BY timestamp DESC LIMIT 20
        """
        rows = conn.execute(query).fetchall()
        conn.close()
        return jsonify([row_to_dict(r) for r in rows])

    if request.method == "POST":
        data = request.json
        timestamp = data.get("timestamp")
        machine_id = data.get("machine_id")
        note = data.get("note")

        query = """
            UPDATE sensor_data
            SET maintenance_note = ?
            WHERE machine_id = ? AND timestamp = ?
        """
        conn.execute(query, (note, machine_id, timestamp))
        conn.commit()
        conn.close()
        return jsonify({"status": "saved"})

# --------- 6. EXPORT REPORT ---------
@app.route("/api/export-pdf", methods=["GET"])
def export_pdf():
    # This is a placeholder for a real PDF export feature
    return jsonify({"message": "PDF generation not implemented in backend yet."})

# --------- Main entry point ---------
if __name__ == "__main__":
    app.run(debug=True)
