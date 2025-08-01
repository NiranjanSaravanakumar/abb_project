import pandas as pd
from sqlalchemy import create_engine

# Load the CSV
csv_path = "workshop_watch_sensor_data_24hr_full.csv"
df = pd.read_csv(csv_path)

# Create SQLite DB (file-based, no server needed)
engine = create_engine("sqlite:///workshop_watch.db")

# Write data to table 'sensor_data'
df.to_sql("sensor_data", con=engine, if_exists="replace", index=False)

print("✅ Data ingested successfully into SQLite DB: workshop_watch.db")
