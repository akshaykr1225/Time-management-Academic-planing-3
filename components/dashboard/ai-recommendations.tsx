"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Lightbulb, Clock, Target, AlertTriangle } from "lucide-react"

const recommendations = [
  {
    id: 1,
    type: "schedule_optimization",
    priority: "high",
    title: "Optimize Study Schedule",
    content: "I found 3 hours of available time tomorrow morning. Perfect for your ML project!",
    action: "Schedule Now",
    icon: Clock,
    timestamp: "2 minutes ago",
  },
  {
    id: 2,
    type: "deadline_alert",
    priority: "urgent",
    title: "Deadline Approaching",
    content: "Your Database Report is due in 2 days. Consider starting the conclusion section today.",
    action: "Start Task",
    icon: AlertTriangle,
    timestamp: "5 minutes ago",
  },
  {
    id: 3,
    type: "productivity_tip",
    priority: "medium",
    title: "Productivity Boost",
    content: "Your focus is highest between 9-11 AM. Schedule difficult tasks during this window.",
    action: "Apply Tip",
    icon: Target,
    timestamp: "1 hour ago",
  },
  {
    id: 4,
    type: "break_reminder",
    priority: "low",
    title: "Take a Break",
    content: "You've been studying for 2 hours. A 15-minute break will help maintain focus.",
    action: "Start Break",
    icon: Lightbulb,
    timestamp: "Just now",
  },
]

const priorityColors = {
  urgent: "destructive",
  high: "secondary",
  medium: "outline",
  low: "outline",
} as const

const typeColors = {
  schedule_optimization: "text-blue-500",
  deadline_alert: "text-red-500",
  productivity_tip: "text-green-500",
  break_reminder: "text-orange-500",
}

export function AIRecommendations() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Lightbulb className="h-5 w-5" />
          AI Recommendations
        </CardTitle>
        <CardDescription>Personalized suggestions to optimize your productivity</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recommendations.map((rec) => {
            const IconComponent = rec.icon

            return (
              <div key={rec.id} className="p-4 rounded-lg border border-border bg-card/30 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-muted ${typeColors[rec.type]}`}>
                      <IconComponent className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-sm">{rec.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{rec.content}</p>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">{rec.timestamp}</div>
                </div>
                <div className="flex items-center justify-between">
                  <div
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      rec.priority === "urgent"
                        ? "bg-red-100 text-red-700"
                        : rec.priority === "high"
                          ? "bg-orange-100 text-orange-700"
                          : rec.priority === "medium"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {rec.priority}
                  </div>
                  <button className="text-sm text-primary hover:underline">{rec.action}</button>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
