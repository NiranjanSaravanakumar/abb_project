const API_BASE_URL = 'http://localhost:5000/api';

export interface SensorData {
  timestamp: string;
  sensor_value: number;
  machine_id: string;
  sensor_type: string;
  alert_triggered: boolean;
  maintenance_note?: string;
}

export interface LatestReadings {
  machine_id: string;
  sensors: {
    temperature?: SensorData;
    vibration?: SensorData;
    current?: SensorData;
  };
}

export interface HistoricalDataPoint {
  timestamp: string;
  value: number;
}

export interface Alert {
  timestamp: string;
  machine_id: string;
  sensor_type: string;
  sensor_value: number;
  alert_triggered: boolean;
  maintenance_note?: string;
}

export interface MaintenanceNote {
  timestamp: string;
  machine_id: string;
  maintenance_note: string;
}

export interface Prediction {
  machine_id: string;
  sensor_type: string;
  time_to_critical_minutes: number;
}

class ApiService {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Get latest sensor readings for all machines
  async getLatestReadings(): Promise<LatestReadings[]> {
    return this.request<LatestReadings[]>('/latest');
  }

  // Get historical data for a specific machine and sensor
  async getHistoricalData(
    machineId: string,
    sensorType: string,
    timeRange: string = '1h'
  ): Promise<HistoricalDataPoint[]> {
    const params = new URLSearchParams({
      machine_id: machineId,
      sensor_type: sensorType,
      range: timeRange,
    });
    return this.request<HistoricalDataPoint[]>(`/historical?${params}`);
  }

  // Get alerts with optional filtering
  async getAlerts(machineId?: string, sensorType?: string): Promise<Alert[]> {
    const params = new URLSearchParams();
    if (machineId) params.append('machine_id', machineId);
    if (sensorType) params.append('sensor_type', sensorType);
    
    const queryString = params.toString();
    return this.request<Alert[]>(`/alerts${queryString ? `?${queryString}` : ''}`);
  }

  // Get maintenance notes
  async getMaintenanceNotes(): Promise<MaintenanceNote[]> {
    return this.request<MaintenanceNote[]>('/maintenance');
  }

  // Add maintenance note
  async addMaintenanceNote(note: {
    timestamp: string;
    machine_id: string;
    note: string;
  }): Promise<{ status: string }> {
    return this.request<{ status: string }>('/maintenance', {
      method: 'POST',
      body: JSON.stringify(note),
    });
  }

  // Get prediction for time to critical
  async getPrediction(machineId: string, sensorType: string): Promise<Prediction> {
    const params = new URLSearchParams({
      machine_id: machineId,
      sensor_type: sensorType,
    });
    return this.request<Prediction>(`/predict?${params}`);
  }

  // Export PDF report
  async exportPdf(): Promise<{ message: string }> {
    return this.request<{ message: string }>('/export-pdf');
  }
}

export const apiService = new ApiService(); 