"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Clock, Search, Calendar } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface AvailableSlot {
  start: string
  end: string
  duration_hours: number
  recommended_for: string[]
}

const mockAvailableSlots: AvailableSlot[] = [
  {
    start: "2024-01-15T10:30:00",
    end: "2024-01-15T12:00:00",
    duration_hours: 1.5,
    recommended_for: ["study", "assignment"],
  },
  {
    start: "2024-01-15T16:15:00",
    end: "2024-01-15T18:00:00",
    duration_hours: 1.75,
    recommended_for: ["study", "project work"],
  },
  {
    start: "2024-01-15T19:00:00",
    end: "2024-01-15T21:00:00",
    duration_hours: 2,
    recommended_for: ["deep work", "assignment", "review"],
  },
]

export function AvailabilityFinder() {
  const [selectedDate, setSelectedDate] = useState("")
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  }

  const handleFindAvailability = async () => {
    if (!selectedDate) return

    setIsLoading(true)
    // Simulate API call
    setTimeout(() => {
      setAvailableSlots(mockAvailableSlots)
      setIsLoading(false)
    }, 1000)
  }

  const handleScheduleSlot = (slot: AvailableSlot) => {
    // This would integrate with the calendar to schedule a study session
    console.log("Scheduling slot:", slot)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          Find Study Time
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <Label htmlFor="date">Select Date</Label>
            <Input id="date" type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
          </div>
          <Button onClick={handleFindAvailability} disabled={!selectedDate || isLoading}>
            {isLoading ? "Finding..." : "Find Available Time"}
          </Button>
        </div>

        {availableSlots.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Available Time Slots</h4>
            {availableSlots.map((slot, index) => (
              <div key={index} className="flex items-center justify-between p-4 rounded-lg border bg-card/30">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">
                      {formatTime(slot.start)} - {formatTime(slot.end)}
                    </span>
                    <Badge variant="outline">{slot.duration_hours}h available</Badge>
                  </div>
                  <div className="flex gap-1">
                    {slot.recommended_for.map((activity) => (
                      <Badge key={activity} variant="secondary" className="text-xs">
                        {activity}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button size="sm" onClick={() => handleScheduleSlot(slot)}>
                  Schedule
                </Button>
              </div>
            ))}
          </div>
        )}

        {selectedDate && availableSlots.length === 0 && !isLoading && (
          <div className="text-center py-6 text-muted-foreground">
            <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>Click "Find Available Time" to see your free slots</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
