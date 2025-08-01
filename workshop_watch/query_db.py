import sqlite3
import pandas as pd

# Connect to the SQLite DB
conn = sqlite3.connect("workshop_watch.db")

# Query 1: Show 5 latest readings
print("\n▶ Latest 5 readings:")
print(pd.read_sql_query("SELECT * FROM sensor_data ORDER BY timestamp DESC LIMIT 5", conn))

# Query 2: Count total records
print("\n▶ Total number of records:")
print(pd.read_sql_query("SELECT COUNT(*) FROM sensor_data", conn))

# Query 3: List distinct machines
print("\n▶ Machine types:")
print(pd.read_sql_query("SELECT DISTINCT machine_id FROM sensor_data", conn))

# Query 4: Show critical temperature alerts for CNC
print("\n▶ Critical temperature alerts (CNC Mill):")
print(pd.read_sql_query("""
    SELECT * FROM sensor_data
    WHERE machine_id = 'cnc_mill' AND sensor_type = 'temperature' AND status = 'Critical'
    ORDER BY timestamp DESC LIMIT 5
""", conn))
