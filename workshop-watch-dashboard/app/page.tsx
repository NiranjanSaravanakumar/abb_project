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

// Types
interface SensorReading {
  timestamp: string
  temperature: number
  vibration: number
  current: number
  machine: string
}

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

interface Alert {
  id: string
  timestamp: string
  machine: string
  sensorType: string
  sensorValue: number
  status: "Warning" | "Critical"
  alertTriggered: boolean
  message?: string
}

interface MaintenanceNote {
  id: string
  timestamp: string
  machine: string
  note: string
  author: string
}

// Mock data generation
const generateMockData = (): SensorReading[] => {
  const machines = ["3D Printer", "CNC Mill", "Air Compressor"]
  const data: SensorReading[] = []
  const now = new Date()

  for (let i = 0; i < 1440; i++) {
    // 24 hours of data
    const timestamp = new Date(now.getTime() - i * 60000).toISOString()

    machines.forEach((machine) => {
      // Generate realistic sensor data with some variation
      const baseTemp = machine === "3D Printer" ? 65 : machine === "CNC Mill" ? 45 : 35
      const baseVib = machine === "3D Printer" ? 2.5 : machine === "CNC Mill" ? 8.0 : 1.2
      const baseCurrent = machine === "3D Printer" ? 12 : machine === "CNC Mill" ? 25 : 8

      data.push({
        timestamp,
        machine,
        temperature: baseTemp + (Math.random() - 0.5) * 20,
        vibration: baseVib + (Math.random() - 0.5) * 5,
        current: baseCurrent + (Math.random() - 0.5) * 10,
      })
    })
  }

  return data.reverse()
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
  const [sensorData, setSensorData] = useState<SensorReading[]>([])
  const [machineStatuses, setMachineStatuses] = useState<MachineStatus[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [maintenanceNotes, setMaintenanceNotes] = useState<MaintenanceNote[]>([])
  const [selectedMachine, setSelectedMachine] = useState<string>("3D Printer")
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>("1h")
  const [selectedSensor, setSelectedSensor] = useState<string>("temperature")
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userRole, setUserRole] = useState<"Admin" | "Staff">("Staff")
  const [expandedMaintenance, setExpandedMaintenance] = useState<string[]>([])
  const [alertFilter, setAlertFilter] = useState({ machine: "all", sensor: "all", severity: "all" })
  const [newMaintenanceNote, setNewMaintenanceNote] = useState("")
  const [selectedMaintenanceMachine, setSelectedMaintenanceMachine] = useState("3D Printer")

  // Initialize data
  useEffect(() => {
    const mockData = generateMockData()
    setSensorData(mockData)

    // Generate initial alerts
    const initialAlerts: Alert[] = []
    mockData.slice(-50).forEach((reading, index) => {
      const tempStatus = getSensorStatus(reading.temperature, "temperature")
      const vibStatus = getSensorStatus(reading.vibration, "vibration")
      const currentStatus = getSensorStatus(reading.current, "current")

      if (tempStatus === "Critical") {
        initialAlerts.push({
          id: `alert-${index}-temp`,
          timestamp: reading.timestamp,
          machine: reading.machine,
          sensorType: "Temperature",
          sensorValue: reading.temperature,
          status: "Critical",
          alertTriggered: true,
          message: "Temperature exceeded critical threshold",
        })
      }

      if (vibStatus === "Critical") {
        initialAlerts.push({
          id: `alert-${index}-vib`,
          timestamp: reading.timestamp,
          machine: reading.machine,
          sensorType: "Vibration",
          sensorValue: reading.vibration,
          status: "Critical",
          alertTriggered: true,
          message: "Vibration levels critically high - check for mechanical issues",
        })
      }

      if (currentStatus === "Critical") {
        initialAlerts.push({
          id: `alert-${index}-current`,
          timestamp: reading.timestamp,
          machine: reading.machine,
          sensorType: "Current",
          sensorValue: reading.current,
          status: "Critical",
          alertTriggered: true,
          message: "Current draw exceeds safe operating limits",
        })
      }
    })

    setAlerts(initialAlerts)

    // Generate maintenance notes
    setMaintenanceNotes([
      {
        id: "1",
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        machine: "3D Printer",
        note: "Cleaned nozzle and replaced filament",
        author: "Tech-01",
      },
      {
        id: "2",
        timestamp: new Date(Date.now() - 172800000).toISOString(),
        machine: "CNC Mill",
        note: "Lubricated spindle bearings",
        author: "Tech-02",
      },
      {
        id: "3",
        timestamp: new Date(Date.now() - 259200000).toISOString(),
        machine: "Air Compressor",
        note: "Replaced air filter",
        author: "Tech-01",
      },
    ])
  }, [])

  // Update machine statuses
  useEffect(() => {
    if (sensorData.length === 0) return

    const machines = ["3D Printer", "CNC Mill", "Air Compressor"]
    const statuses: MachineStatus[] = machines.map((machine) => {
      const latestReading = sensorData
        .filter((d) => d.machine === machine)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0]

      if (!latestReading) {
        return {
          name: machine,
          temperature: { value: 0, status: "OK" },
          vibration: { value: 0, status: "OK" },
          current: { value: 0, status: "OK" },
          healthScore: 0,
          lastUpdated: "",
          isOnline: false,
        }
      }

      const tempStatus = getSensorStatus(latestReading.temperature, "temperature")
      const vibStatus = getSensorStatus(latestReading.vibration, "vibration")
      const currentStatus = getSensorStatus(latestReading.current, "current")

      const healthScore = calculateHealthScore(
        latestReading.temperature,
        latestReading.vibration,
        latestReading.current,
      )

      const isOnline = new Date().getTime() - new Date(latestReading.timestamp).getTime() < 300000 // 5 minutes

      return {
        name: machine,
        temperature: { value: latestReading.temperature, status: tempStatus },
        vibration: { value: latestReading.vibration, status: vibStatus },
        current: { value: latestReading.current, status: currentStatus },
        healthScore,
        lastUpdated: latestReading.timestamp,
        isOnline,
        timeToCritical:
          tempStatus === "Warning" || vibStatus === "Warning" || currentStatus === "Warning"
            ? `${Math.floor(Math.random() * 120 + 30)} minutes`
            : undefined,
      }
    })

    setMachineStatuses(statuses)
  }, [sensorData])

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      const machines = ["3D Printer", "CNC Mill", "Air Compressor"]
      const newReadings: SensorReading[] = machines.map((machine) => {
        const baseTemp = machine === "3D Printer" ? 65 : machine === "CNC Mill" ? 45 : 35
        const baseVib = machine === "3D Printer" ? 2.5 : machine === "CNC Mill" ? 8.0 : 1.2
        const baseCurrent = machine === "3D Printer" ? 12 : machine === "CNC Mill" ? 25 : 8

        return {
          timestamp: new Date().toISOString(),
          machine,
          temperature: baseTemp + (Math.random() - 0.5) * 20,
          vibration: baseVib + (Math.random() - 0.5) * 5,
          current: baseCurrent + (Math.random() - 0.5) * 10,
        }
      })

      setSensorData((prev) => [...prev.slice(-1439), ...newReadings])
    }, 60000) // Update every minute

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
    const timeRanges = {
      "1h": 60,
      "6h": 360,
      "24h": 1440,
    }

    const minutes = timeRanges[selectedTimeRange as keyof typeof timeRanges]
    const filteredData = sensorData
      .filter((d) => d.machine === selectedMachine)
      .slice(-minutes)
      .map((d) => ({
        timestamp: new Date(d.timestamp).toLocaleTimeString(),
        value: d[selectedSensor as keyof SensorReading] as number,
        status: getSensorStatus(d[selectedSensor as keyof SensorReading] as number, selectedSensor as any),
      }))

    return filteredData
  }

  const filteredAlerts = alerts.filter((alert) => {
    if (alertFilter.machine !== "all" && alert.machine !== alertFilter.machine) return false
    if (alertFilter.sensor !== "all" && alert.sensorType.toLowerCase() !== alertFilter.sensor) return false
    if (alertFilter.severity !== "all" && alert.status !== alertFilter.severity) return false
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
    // Simulate data refresh
    const mockData = generateMockData()
    setSensorData(mockData)
  }

  const handleExportReport = () => {
    // Simulate PDF export
    const reportData = {
      timestamp: new Date().toISOString(),
      machines: machineStatuses,
      alerts: alerts.slice(-20),
      maintenanceNotes: maintenanceNotes.slice(-10),
    }

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `workshop-watch-report-${new Date().toISOString().split("T")[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const addMaintenanceNote = () => {
    if (!newMaintenanceNote.trim()) return

    const note: MaintenanceNote = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      machine: selectedMaintenanceMachine,
      note: newMaintenanceNote,
      author: userRole === "Admin" ? "Admin-User" : "Staff-User",
    }

    setMaintenanceNotes((prev) => [note, ...prev])
    setNewMaintenanceNote("")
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
              <Button onClick={handleRefresh} variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={handleExportReport} variant="outline" size="sm" disabled={sensorData.length === 0}>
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
                      Last updated: {new Date(machine.lastUpdated).toLocaleString()}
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
                            .filter((note) => note.machine === machine.name)
                            .slice(0, 5)
                            .map((note) => (
                              <div key={note.id} className="text-xs bg-gray-50 p-2 rounded">
                                <p className="font-medium">{note.note}</p>
                                <p className="text-gray-500">
                                  {new Date(note.timestamp).toLocaleDateString()} - {note.author}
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
                                    <Select value={machine.name} onValueChange={setSelectedMaintenanceMachine}>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="3D Printer">3D Printer</SelectItem>
                                        <SelectItem value="CNC Mill">CNC Mill</SelectItem>
                                        <SelectItem value="Air Compressor">Air Compressor</SelectItem>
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
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Historical Trend Charts</h2>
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
                      <SelectItem value="3D Printer">3D Printer</SelectItem>
                      <SelectItem value="CNC Mill">CNC Mill</SelectItem>
                      <SelectItem value="Air Compressor">Air Compressor</SelectItem>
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
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Alert & Rule Engine</h2>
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
                    {filteredAlerts.slice(0, 20).map((alert) => (
                      <TableRow key={alert.id}>
                        <TableCell className="text-sm">{new Date(alert.timestamp).toLocaleString()}</TableCell>
                        <TableCell>{alert.machine}</TableCell>
                        <TableCell>{alert.sensorType}</TableCell>
                        <TableCell>
                          {alert.sensorValue.toFixed(2)}
                          {alert.sensorType === "Temperature"
                            ? "°C"
                            : alert.sensorType === "Vibration"
                              ? " mm/s"
                              : " A"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={alert.status === "Critical" ? "destructive" : "secondary"}>
                            {alert.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={alert.alertTriggered ? "destructive" : "secondary"}>
                            {alert.alertTriggered ? "Yes" : "No"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm max-w-xs truncate">{alert.message}</TableCell>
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
