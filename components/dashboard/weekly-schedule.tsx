"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, BookOpen, Coffee, Dumbbell } from "lucide-react"

const scheduleData = [
  {
    day: "Today",
    date: "March 13",
    events: [
      { time: "09:00", title: "Machine Learning Lecture", type: "class", duration: "1.5h" },
      { time: "11:00", title: "Study: ML Project", type: "study", duration: "2h" },
      { time: "14:00", title: "Database Systems Lab", type: "class", duration: "2h" },
      { time: "16:30", title: "Break", type: "break", duration: "30m" },
      { time: "17:00", title: "Work on DB Report", type: "study", duration: "2h" },
    ],
  },
  {
    day: "Tomorrow",
    date: "March 14",
    events: [
      { time: "10:00", title: "Linear Algebra", type: "class", duration: "1h" },
      { time: "13:00", title: "Lunch Break", type: "break", duration: "1h" },
      { time: "15:00", title: "Final Project Work", type: "study", duration: "3h" },
      { time: "19:00", title: "Gym", type: "personal", duration: "1h" },
    ],
  },
]

const eventIcons = {
  class: BookOpen,
  study: Clock,
  break: Coffee,
  personal: Dumbbell,
}

const eventColors = {
  class: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  study: "bg-green-500/10 text-green-500 border-green-500/20",
  break: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  personal: "bg-purple-500/10 text-purple-500 border-purple-500/20",
}

export function WeeklySchedule() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Weekly Schedule</CardTitle>
        <CardDescription>AI-optimized schedule for maximum productivity</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {scheduleData.map((day) => (
            <div key={day.day} className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{day.day}</h3>
                <span className="text-sm text-muted-foreground">{day.date}</span>
              </div>

              <div className="space-y-2">
                {day.events.map((event, index) => {
                  const EventIcon = eventIcons[event.type as keyof typeof eventIcons]

                  return (
                    <div key={index} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card/30">
                      <div className="text-sm font-mono text-muted-foreground w-12">{event.time}</div>

                      <div className={`p-2 rounded-lg border ${eventColors[event.type as keyof typeof eventColors]}`}>
                        <EventIcon className="h-4 w-4" />
                      </div>

                      <div className="flex-1">
                        <div className="font-medium text-balance">{event.title}</div>
                        <div className="text-sm text-muted-foreground">{event.duration}</div>
                      </div>

                      <Badge variant="outline" className="text-xs">
                        {event.type}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-border flex gap-2">
          <Button variant="outline" className="flex-1 bg-transparent">
            <Calendar className="h-4 w-4 mr-2" />
            View Full Calendar
          </Button>
          <Button className="flex-1">Optimize Schedule</Button>
        </div>
      </CardContent>
    </Card>
  )
}
