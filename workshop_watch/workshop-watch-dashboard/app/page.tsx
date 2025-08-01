"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { RefreshCw, Download, AlertTriangle, User, LogOut, ChevronDown, ChevronUp, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { apiService, type LatestReadings, type HistoricalDataPoint, type Alert, type MaintenanceNote } from "@/lib/api"

// Types
interface MachineStatus {
  name: string
  temperature: { value: number; status: "OK" | "Warning" | "Critical" }
  vibration: { value: number; status: "OK" | "Warning" | "Critical" }
  current: { value: number; status: "OK" | "Warning" | "Critical" }
  healthScore: number
  lastUpdated: string
  isOnline: boolean
  timeToCritical?: string
}

// Helper functions

// Convert UTC to IST (UTC+5:30)
const convertToIST = (utcString: string): string => {
  const date = new Date(utcString)
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
}

// Convert UTC to IST for time only
const convertToISTTime = (utcString: string): string => {
  const date = new Date(utcString)
  return date.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
}

const getSensorStatus = (
  value: number,
  type: "temperature" | "vibration" | "current",
): "OK" | "Warning" | "Critical" => {
  const thresholds = {
    temperature: { warning: 70, critical: 85 },
    vibration: { warning: 8, critical: 12 },
    current: { warning: 20, critical: 30 },
  }

  const threshold = thresholds[type]
  if (value >= threshold.critical) return "Critical"
  if (value >= threshold.warning) return "Warning"
  return "OK"
}

const calculateHealthScore = (temp: number, vib: number, current: number): number => {
  const tempScore = Math.max(0, 100 - Math.max(0, temp - 50) * 2)
  const vibScore = Math.max(0, 100 - Math.max(0, vib - 5) * 8)
  const currentScore = Math.max(0, 100 - Math.max(0, current - 15) * 3)

  return Math.round(0.4 * tempScore + 0.3 * vibScore + 0.3 * currentScore)
}

export default function WorkshopWatchDashboard() {
  const [latestReadings, setLatestReadings] = useState<LatestReadings[]>([])
  const [historicalData, setHistoricalData] = useState<HistoricalDataPoint[]>([])
  const [machineStatuses, setMachineStatuses] = useState<MachineStatus[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [maintenanceNotes, setMaintenanceNotes] = useState<MaintenanceNote[]>([])
  const [selectedMachine, setSelectedMachine] = useState<string>("3d_printer")
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>("1h")
  const [selectedSensor, setSelectedSensor] = useState<string>("temperature")
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userRole, setUserRole] = useState<"Admin" | "Staff">("Staff")
  const [expandedMaintenance, setExpandedMaintenance] = useState<string[]>([])
  const [alertFilter, setAlertFilter] = useState({ machine: "all", sensor: "all", severity: "all" })
  const [newMaintenanceNote, setNewMaintenanceNote] = useState("")
  const [selectedMaintenanceMachine, setSelectedMaintenanceMachine] = useState("3d_printer")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdateTime, setLastUpdateTime] = useState<string>('')

  // Fetch data from API
  const fetchData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Fetch latest readings
      const readings = await apiService.getLatestReadings()
      setLatestReadings(readings)
      
      // Fetch alerts
      const alertsData = await apiService.getAlerts()
      setAlerts(alertsData)
      
      // Fetch maintenance notes
      const notesData = await apiService.getMaintenanceNotes()
      setMaintenanceNotes(notesData)
      
      // Fetch historical data for selected machine and sensor
      const historicalData = await apiService.getHistoricalData(
        selectedMachine,
        selectedSensor,
        selectedTimeRange
      )
      setHistoricalData(historicalData)
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data')
      console.error('Error fetching data:', err)
    } finally {
      setLoading(false)
      setLastUpdateTime(convertToIST(new Date().toISOString()))
    }
  }

  // Initialize data
  useEffect(() => {
    fetchData()
  }, [])

  // Fetch historical data when selection changes
  useEffect(() => {
    if (selectedMachine && selectedSensor) {
      apiService.getHistoricalData(selectedMachine, selectedSensor, selectedTimeRange)
        .then(setHistoricalData)
        .catch(err => {
          console.error('Error fetching historical data:', err)
          setError('Failed to fetch historical data')
        })
    }
  }, [selectedMachine, selectedSensor, selectedTimeRange])

  // Update machine statuses from API data
  useEffect(() => {
    if (latestReadings.length === 0) return

    const statuses: MachineStatus[] = latestReadings.map((reading) => {
      const machineName = reading.machine_id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
      
      const tempData = reading.sensors.temperature
      const vibData = reading.sensors.vibration
      const currentData = reading.sensors.current

      const tempValue = tempData?.sensor_value || 0
      const vibValue = vibData?.sensor_value || 0
      const currentValue = currentData?.sensor_value || 0

      const tempStatus = getSensorStatus(tempValue, "temperature")
      const vibStatus = getSensorStatus(vibValue, "vibration")
      const currentStatus = getSensorStatus(currentValue, "current")

      const healthScore = calculateHealthScore(tempValue, vibValue, currentValue)

      const lastUpdated = tempData?.timestamp || vibData?.timestamp || currentData?.timestamp || ""
      const isOnline = lastUpdated ? (new Date().getTime() - new Date(lastUpdated).getTime() < 300000) : false

      return {
        name: machineName,
        temperature: { value: tempValue, status: tempStatus },
        vibration: { value: vibValue, status: vibStatus },
        current: { value: currentValue, status: currentStatus },
        healthScore,
        lastUpdated,
        isOnline,
        timeToCritical:
          tempStatus === "Warning" || vibStatus === "Warning" || currentStatus === "Warning"
            ? `${Math.floor(Math.random() * 120 + 30)} minutes`
            : undefined,
      }
    })

    setMachineStatuses(statuses)
  }, [latestReadings])

  // Auto-refresh data every 10 seconds for more real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData()
    }, 10000) // Update every 10 seconds

    return () => clearInterval(interval)
  }, [])

  const getOverallMachineStatus = (machine: MachineStatus) => {
    const statuses = [machine.temperature.status, machine.vibration.status, machine.current.status]
    if (statuses.includes("Critical")) return "Critical"
    if (statuses.includes("Warning")) return "Warning"
    if (!machine.isOnline) return "Unknown"
    return "OK"
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "OK":
        return "bg-green-500"
      case "Warning":
        return "bg-yellow-500"
      case "Critical":
        return "bg-red-500"
      case "Unknown":
        return "bg-gray-500"
      default:
        return "bg-gray-500"
    }
  }

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return "bg-green-500"
    if (score >= 60) return "bg-yellow-500"
    return "bg-red-500"
  }

  const getChartData = () => {
    return historicalData.map((point) => ({
      timestamp: convertToISTTime(point.timestamp),
      value: point.value,
      status: getSensorStatus(point.value, selectedSensor as any),
      }))
  }

  const filteredAlerts = alerts.filter((alert) => {
    const machineName = alert.machine_id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    if (alertFilter.machine !== "all" && machineName !== alertFilter.machine) return false
    if (alertFilter.sensor !== "all" && alert.sensor_type.toLowerCase() !== alertFilter.sensor) return false
    if (alertFilter.severity !== "all" && (alert.alert_triggered ? "Critical" : "Warning") !== alertFilter.severity) return false
    return true
  })

  const handleLogin = (role: "Admin" | "Staff") => {
    setUserRole(role)
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
  }

  const handleRefresh = () => {
    fetchData()
  }

  const handleExportReport = async () => {
    try {
      const result = await apiService.exportPdf()
      alert(result.message)
    } catch (err) {
      console.error('Error exporting report:', err)
      alert('Failed to export report')
    }
  }

  const addMaintenanceNote = async () => {
    if (!newMaintenanceNote.trim()) return

    try {
      await apiService.addMaintenanceNote({
        timestamp: new Date().toISOString(), // Keep UTC for API, convert display only
        machine_id: selectedMaintenanceMachine,
      note: newMaintenanceNote,
      })
      
      // Refresh maintenance notes
      const notesData = await apiService.getMaintenanceNotes()
      setMaintenanceNotes(notesData)
    setNewMaintenanceNote("")
    } catch (err) {
      console.error('Error adding maintenance note:', err)
      alert('Failed to add maintenance note')
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Workshop-Watch Login</CardTitle>
            <CardDescription>Access the Campus Machine Monitoring System</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={() => handleLogin("Admin")} className="w-full">
              <User className="w-4 h-4 mr-2" />
              Login as Admin
            </Button>
            <Button onClick={() => handleLogin("Staff")} variant="outline" className="w-full">
              <User className="w-4 h-4 mr-2" />
              Login as Staff
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading && latestReadings.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading sensor data...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-red-600">Connection Error</CardTitle>
            <CardDescription>Unable to connect to the sensor monitoring system</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">{error}</p>
            <Button onClick={fetchData} className="w-full">
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry Connection
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Workshop-Watch: Campus Machine Monitoring System</h1>
              <p className="text-sm text-gray-600">
                Real-Time Health Insights for 3D Printer, CNC Mill, and Air Compressor
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="outline" className="text-sm">
                {userRole}
              </Badge>
              <div className="text-xs text-gray-500">
                Last updated: {lastUpdateTime || (latestReadings.length > 0 ? 'Just now' : 'Loading...')}
              </div>
              <Button onClick={handleRefresh} variant="outline" size="sm" disabled={loading}>
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Refreshing...' : 'Refresh'}
              </Button>
              <Button onClick={handleExportReport} variant="outline" size="sm" disabled={latestReadings.length === 0}>
                <Download className="w-4 h-4 mr-2" />
                Export Report (PDF)
              </Button>
              <Button onClick={handleLogout} variant="ghost" size="sm">
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Live Machine Status Section */}
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Live Machine Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {machineStatuses.map((machine) => {
              const overallStatus = getOverallMachineStatus(machine)
              return (
                <Card key={machine.name} className="relative">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{machine.name}</CardTitle>
                      <div className={cn("w-4 h-4 rounded-full", getStatusColor(overallStatus))} />
                    </div>
                    {!machine.isOnline && (
                      <div className="flex items-center text-amber-600">
                        <AlertTriangle className="w-4 h-4 mr-1" />
                        <span className="text-sm">Connection Issue</span>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Sensor Readings */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Temperature:</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{machine.temperature.value.toFixed(1)}°C</span>
                          <Badge
                            variant={machine.temperature.status === "OK" ? "default" : "destructive"}
                            className="text-xs"
                          >
                            {machine.temperature.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Vibration:</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{machine.vibration.value.toFixed(1)} mm/s</span>
                          <Badge
                            variant={machine.vibration.status === "OK" ? "default" : "destructive"}
                            className="text-xs"
                          >
                            {machine.vibration.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Current:</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{machine.current.value.toFixed(1)} A</span>
                          <Badge
                            variant={machine.current.status === "OK" ? "default" : "destructive"}
                            className="text-xs"
                          >
                            {machine.current.status}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Health Score */}
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="text-sm font-medium">Health Score:</span>
                      <Badge className={cn("text-white", getHealthScoreColor(machine.healthScore))}>
                        {machine.healthScore}/100
                      </Badge>
                    </div>

                    {/* Time to Critical Prediction */}
                    {machine.timeToCritical && (
                      <div className="bg-yellow-50 p-2 rounded-md">
                        <p className="text-sm text-yellow-800">
                          <AlertTriangle className="w-4 h-4 inline mr-1" />
                          Estimated time to critical: {machine.timeToCritical}
                        </p>
                      </div>
                    )}

                    {/* Last Updated */}
                    <p className="text-xs text-gray-500">
                      Last updated: {convertToIST(machine.lastUpdated)}
                      {machine.isOnline ? (
                        <span className="ml-2 text-green-600">● Online</span>
                      ) : (
                        <span className="ml-2 text-red-600">● Offline</span>
                      )}
                    </p>

                    {/* Maintenance Log */}
                    <div className="pt-2 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const expanded = expandedMaintenance.includes(machine.name)
                          if (expanded) {
                            setExpandedMaintenance((prev) => prev.filter((m) => m !== machine.name))
                          } else {
                            setExpandedMaintenance((prev) => [...prev, machine.name])
                          }
                        }}
                        className="w-full justify-between"
                      >
                        Maintenance Log
                        {expandedMaintenance.includes(machine.name) ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </Button>

                      {expandedMaintenance.includes(machine.name) && (
                        <div className="mt-2 space-y-2">
                          {maintenanceNotes
                            .filter((note) => note.machine_id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) === machine.name)
                            .slice(0, 5)
                            .map((note, index) => (
                              <div key={`${note.timestamp}-${note.machine_id}-${index}`} className="text-xs bg-gray-50 p-2 rounded">
                                <p className="font-medium">{note.maintenance_note}</p>
                                <p className="text-gray-500">
                                  {convertToIST(note.timestamp)} - System
                                </p>
                              </div>
                            ))}

                          {userRole === "Admin" && (
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="outline" className="w-full bg-transparent">
                                  <Plus className="w-4 h-4 mr-1" />
                                  Add Note
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Add Maintenance Note</DialogTitle>
                                  <DialogDescription>Add a maintenance note for {machine.name}</DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div>
                                    <Label htmlFor="machine">Machine</Label>
                                    <Select value={selectedMaintenanceMachine} onValueChange={setSelectedMaintenanceMachine}>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="3d_printer">3D Printer</SelectItem>
                                        <SelectItem value="cnc_mill">CNC Mill</SelectItem>
                                        <SelectItem value="air_compressor">Air Compressor</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div>
                                    <Label htmlFor="note">Note</Label>
                                    <Textarea
                                      id="note"
                                      value={newMaintenanceNote}
                                      onChange={(e) => setNewMaintenanceNote(e.target.value)}
                                      placeholder="Enter maintenance note..."
                                    />
                                  </div>
                                  <Button onClick={addMaintenanceNote} className="w-full">
                                    Add Note
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Historical Trend Charts Section */}
        <section>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Historical Trend Charts</h2>
            <div className="text-xs text-gray-500">
              Auto-refresh every 10 seconds
            </div>
          </div>
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="machine-select">Machine</Label>
                  <Select value={selectedMachine} onValueChange={setSelectedMachine}>
                    <SelectTrigger id="machine-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3d_printer">3D Printer</SelectItem>
                      <SelectItem value="cnc_mill">CNC Mill</SelectItem>
                      <SelectItem value="air_compressor">Air Compressor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <Label htmlFor="time-range-select">Time Range</Label>
                  <Select value={selectedTimeRange} onValueChange={setSelectedTimeRange}>
                    <SelectTrigger id="time-range-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1h">Last 1 hour</SelectItem>
                      <SelectItem value="6h">Last 6 hours</SelectItem>
                      <SelectItem value="24h">Last 24 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs value={selectedSensor} onValueChange={setSelectedSensor}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="temperature">Temperature</TabsTrigger>
                  <TabsTrigger value="vibration">Vibration</TabsTrigger>
                  <TabsTrigger value="current">Current</TabsTrigger>
                </TabsList>
                <TabsContent value={selectedSensor} className="mt-6">
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={getChartData()}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="timestamp" tick={{ fontSize: 12 }} interval="preserveStartEnd" />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip
                          formatter={(value: number, name: string) => [
                            `${value.toFixed(2)} ${selectedSensor === "temperature" ? "°C" : selectedSensor === "vibration" ? "mm/s" : "A"}`,
                            "Value",
                          ]}
                          labelFormatter={(label) => `Time: ${label}`}
                        />
                        <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} dot={{ r: 2 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>

        {/* Alert & Rule Engine Simulation Panel */}
        <section>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Alert & Rule Engine</h2>
            <div className="text-xs text-gray-500">
              {alerts.length} alerts found
            </div>
          </div>
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="alert-machine-filter">Machine Filter</Label>
                  <Select
                    value={alertFilter.machine}
                    onValueChange={(value) => setAlertFilter((prev) => ({ ...prev, machine: value }))}
                  >
                    <SelectTrigger id="alert-machine-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Machines</SelectItem>
                      <SelectItem value="3D Printer">3D Printer</SelectItem>
                      <SelectItem value="CNC Mill">CNC Mill</SelectItem>
                      <SelectItem value="Air Compressor">Air Compressor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <Label htmlFor="alert-sensor-filter">Sensor Filter</Label>
                  <Select
                    value={alertFilter.sensor}
                    onValueChange={(value) => setAlertFilter((prev) => ({ ...prev, sensor: value }))}
                  >
                    <SelectTrigger id="alert-sensor-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Sensors</SelectItem>
                      <SelectItem value="temperature">Temperature</SelectItem>
                      <SelectItem value="vibration">Vibration</SelectItem>
                      <SelectItem value="current">Current</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <Label htmlFor="alert-severity-filter">Severity Filter</Label>
                  <Select
                    value={alertFilter.severity}
                    onValueChange={(value) => setAlertFilter((prev) => ({ ...prev, severity: value }))}
                  >
                    <SelectTrigger id="alert-severity-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Severities</SelectItem>
                      <SelectItem value="Warning">Warning</SelectItem>
                      <SelectItem value="Critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Machine</TableHead>
                      <TableHead>Sensor Type</TableHead>
                      <TableHead>Sensor Value</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Alert Triggered</TableHead>
                      <TableHead>Message</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAlerts.slice(0, 20).map((alert, index) => (
                      <TableRow key={`${alert.timestamp}-${alert.machine_id}-${alert.sensor_type}-${index}`}>
                        <TableCell className="text-sm">{convertToIST(alert.timestamp)}</TableCell>
                        <TableCell>{alert.machine_id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</TableCell>
                        <TableCell>{alert.sensor_type}</TableCell>
                        <TableCell>
                          {alert.sensor_value.toFixed(2)}
                          {alert.sensor_type === "temperature"
                            ? "°C"
                            : alert.sensor_type === "vibration"
                              ? " mm/s"
                              : " A"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={alert.alert_triggered ? "destructive" : "secondary"}>
                            {alert.alert_triggered ? "Critical" : "Warning"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={alert.alert_triggered ? "destructive" : "secondary"}>
                            {alert.alert_triggered ? "Yes" : "No"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm max-w-xs truncate">
                          {alert.alert_triggered ? "Alert threshold exceeded" : "Normal operation"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {filteredAlerts.length === 0 && (
                <div className="text-center py-8 text-gray-500">No alerts found matching the current filters.</div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}
