# Workshop-Watch: Campus Machine Monitoring System

A real-time sensor monitoring dashboard for campus workshop machines including 3D printers, CNC mills, and air compressors.

## 🏗️ Architecture

- **Backend**: Flask API with SQLite database
- **Frontend**: React with TypeScript and Tailwind CSS
- **Real-time**: Auto-refresh every 30 seconds
- **CORS**: Enabled for cross-origin requests

## 🚀 Quick Start

### Option 1: Automated Setup (Recommended)

1. **Install Python dependencies:**
   ```bash
   pip install flask flask-cors pandas
   ```

2. **Install Node.js dependencies:**
   ```bash
   cd workshop-watch-dashboard
   npm install
   ```

3. **Start both servers:**
   ```bash
   python start_dev.py
   ```

This will start:
- Flask backend on http://localhost:5000
- React frontend on http://localhost:3000

### Option 2: Manual Setup

1. **Start Flask backend:**
   ```bash
   python app.py
   ```

2. **Start React frontend (in a new terminal):**
   ```bash
   cd workshop-watch-dashboard
   npm run dev
   ```

## 📊 Features

### Real-time Monitoring
- Live sensor readings (temperature, vibration, current)
- Machine health scores
- Online/offline status
- Time-to-critical predictions

### Historical Data
- Interactive charts for sensor trends
- Configurable time ranges (1h, 6h, 24h)
- Multiple sensor types per machine

### Alert System
- Real-time alert monitoring
- Filterable by machine, sensor, and severity
- Alert threshold management

### Maintenance Log
- Add maintenance notes
- View maintenance history
- Role-based access (Admin/Staff)

## 🔧 API Endpoints

### Live Data
- `GET /api/latest` - Latest sensor readings for all machines

### Historical Data
- `GET /api/historical?machine_id=X&sensor_type=Y&range=Z` - Historical sensor data

### Alerts
- `GET /api/alerts` - Get all alerts with optional filtering

### Maintenance
- `GET /api/maintenance` - Get maintenance notes
- `POST /api/maintenance` - Add maintenance note

### Predictions
- `GET /api/predict?machine_id=X&sensor_type=Y` - Time to critical prediction

## 🗄️ Database

The system uses SQLite with the following schema:

```sql
CREATE TABLE sensor_data (
    timestamp TEXT,
    machine_id TEXT,
    sensor_type TEXT,
    sensor_value REAL,
    alert_triggered BOOLEAN,
    maintenance_note TEXT
);
```

## 🔄 Data Flow

1. **Sensor Data Ingestion**: CSV data imported to SQLite
2. **API Layer**: Flask provides RESTful endpoints
3. **Frontend**: React fetches and displays data
4. **Real-time Updates**: Auto-refresh every 30 seconds

## 🛠️ Development

### Backend Development
- Flask app with CORS enabled
- SQLite database for data storage
- RESTful API design

### Frontend Development
- React with TypeScript
- Tailwind CSS for styling
- Recharts for data visualization
- Shadcn/ui components

### Data Sources
- CSV files with sensor data
- SQLite database for persistence
- Real-time sensor simulation

## 🔐 Authentication

The frontend includes a simple login system:
- **Admin**: Full access to all features
- **Staff**: Limited access to maintenance notes

## 📈 Monitoring Features

### Machine Status
- Temperature monitoring (°C)
- Vibration monitoring (mm/s)
- Current monitoring (A)
- Health score calculation
- Online/offline detection

### Alert Thresholds
- Temperature: Warning 70°C, Critical 85°C
- Vibration: Warning 8 mm/s, Critical 12 mm/s
- Current: Warning 20A, Critical 30A

## 🚨 Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure Flask-CORS is installed and enabled
2. **Database Issues**: Check if SQLite database exists and has data
3. **Port Conflicts**: Ensure ports 5000 and 3000 are available
4. **Node Modules**: Run `npm install` in the React directory

### Debug Mode

Enable debug mode in Flask:
```python
app.run(debug=True, host='0.0.0.0', port=5000)
```

## 📝 License

This project is for educational and demonstration purposes.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Workshop-Watch** - Real-time campus machine monitoring made simple. 