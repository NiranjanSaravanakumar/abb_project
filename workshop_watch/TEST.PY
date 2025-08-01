import sqlite3

conn = sqlite3.connect("workshop_watch_sensor_data_24hr_full.db")
cursor = conn.cursor()

# List all tables
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
tables = cursor.fetchall()
print("Tables:", tables)

# If 'sensor_data' exists, print its columns
if any('sensor_data' in table for table in tables):
    cursor.execute("PRAGMA table_info(sensor_data);")
    columns = cursor.fetchall()
    print("sensor_data columns:")
    for col in columns:
        print(col)
else:
    print("❌ 'sensor_data' table not found!")

conn.close()
