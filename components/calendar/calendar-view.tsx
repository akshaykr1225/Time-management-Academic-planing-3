"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, Plus, ExternalLink } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface CalendarEvent {
  id: string
  title: string
  description: string
  start_time: string
  end_time: string
  event_type: "class" | "study" | "assignment" | "external" | "break"
  priority: "low" | "medium" | "high" | "urgent"
}

const mockEvents: CalendarEvent[] = [
  {
    id: "1",
    title: "Database Systems Lecture",
    description: "Chapter 5: Query Optimization",
    start_time: "2024-01-15T09:00:00",
    end_time: "2024-01-15T10:30:00",
    event_type: "class",
    priority: "high",
  },
  {
    id: "2",
    title: "ML Project Work",
    description: "Complete data preprocessing",
    start_time: "2024-01-15T14:00:00",
    end_time: "2024-01-15T16:00:00",
    event_type: "study",
    priority: "high",
  },
  {
    id: "3",
    title: "Study Break",
    description: "Recommended 15-minute break",
    start_time: "2024-01-15T16:00:00",
    end_time: "2024-01-15T16:15:00",
    event_type: "break",
    priority: "medium",
  },
]

const eventTypeColors = {
  class: "bg-blue-100 text-blue-800 border-blue-200",
  study: "bg-green-100 text-green-800 border-green-200",
  assignment: "bg-orange-100 text-orange-800 border-orange-200",
  external: "bg-purple-100 text-purple-800 border-purple-200",
  break: "bg-gray-100 text-gray-800 border-gray-200",
}

export function CalendarView() {
  const [events, setEvents] = useState<CalendarEvent[]>(mockEvents)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [isAddEventOpen, setIsAddEventOpen] = useState(false)
  const [newEvent, setNewEvent] = useState({
    title: "",
    description: "",
    start_time: "",
    end_time: "",
    event_type: "study" as CalendarEvent["event_type"],
    priority: "medium" as CalendarEvent["priority"],
  })

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const handleAddEvent = () => {
    const event: CalendarEvent = {
      id: Date.now().toString(),
      ...newEvent,
    }
    setEvents([...events, event])
    setNewEvent({
      title: "",
      description: "",
      start_time: "",
      end_time: "",
      event_type: "study",
      priority: "medium",
    })
    setIsAddEventOpen(false)
  }

  const todayEvents = events
    .filter((event) => {
      const eventDate = new Date(event.start_time).toDateString()
      return eventDate === selectedDate.toDateString()
    })
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Calendar & Schedule
            </CardTitle>
            <div className="flex gap-2">
              <Dialog open={isAddEventOpen} onOpenChange={setIsAddEventOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Event
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Event</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        value={newEvent.title}
                        onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                        placeholder="Event title"
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={newEvent.description}
                        onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                        placeholder="Event description"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="start_time">Start Time</Label>
                        <Input
                          id="start_time"
                          type="datetime-local"
                          value={newEvent.start_time}
                          onChange={(e) => setNewEvent({ ...newEvent, start_time: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="end_time">End Time</Label>
                        <Input
                          id="end_time"
                          type="datetime-local"
                          value={newEvent.end_time}
                          onChange={(e) => setNewEvent({ ...newEvent, end_time: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="event_type">Type</Label>
                        <Select
                          value={newEvent.event_type}
                          onValueChange={(value: CalendarEvent["event_type"]) =>
                            setNewEvent({ ...newEvent, event_type: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="class">Class</SelectItem>
                            <SelectItem value="study">Study</SelectItem>
                            <SelectItem value="assignment">Assignment</SelectItem>
                            <SelectItem value="external">External</SelectItem>
                            <SelectItem value="break">Break</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="priority">Priority</Label>
                        <Select
                          value={newEvent.priority}
                          onValueChange={(value: CalendarEvent["priority"]) =>
                            setNewEvent({ ...newEvent, priority: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button onClick={handleAddEvent} className="w-full">
                      Add Event
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Button variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-2" />
                Sync External
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">{formatDate(selectedDate.toISOString())}</div>

            {todayEvents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No events scheduled for today</p>
                <p className="text-sm">Add an event to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {todayEvents.map((event) => (
                  <div key={event.id} className="flex items-center gap-4 p-4 rounded-lg border bg-card/50">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-[120px]">
                      <Clock className="h-4 w-4" />
                      <span>
                        {formatTime(event.start_time)} - {formatTime(event.end_time)}
                      </span>
                    </div>

                    <div className="flex-1">
                      <h4 className="font-medium">{event.title}</h4>
                      {event.description && <p className="text-sm text-muted-foreground mt-1">{event.description}</p>}
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={eventTypeColors[event.event_type]}>
                        {event.event_type}
                      </Badge>
                      <Badge variant={event.priority === "urgent" ? "destructive" : "secondary"}>
                        {event.priority}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
