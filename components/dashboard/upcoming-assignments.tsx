"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Clock, AlertCircle, CheckCircle2, Calendar, BookOpen } from "lucide-react"
import { dataStore } from "@/lib/data-store"
import { useState } from "react"

const priorityColors = {
  urgent: "destructive",
  high: "secondary",
  medium: "outline",
  low: "outline",
} as const

const priorityIcons = {
  urgent: AlertCircle,
  high: Clock,
  medium: Calendar,
  low: BookOpen,
}

export function UpcomingAssignments() {
  const [assignments, setAssignments] = useState(dataStore.getAssignments())

  const handleUpdateProgress = (id: number, newProgress: number) => {
    const updated = dataStore.updateAssignment(id, { progress: newProgress })
    if (updated) {
      setAssignments(dataStore.getAssignments())
    }
  }

  const handleStatusChange = (id: number, newStatus: "pending" | "in_progress" | "completed") => {
    const updated = dataStore.updateAssignment(id, { status: newStatus })
    if (updated) {
      setAssignments(dataStore.getAssignments())
    }
  }

  const getTimeLeft = (dueDate: string) => {
    const now = new Date()
    const due = new Date(dueDate)
    const diffTime = due.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return "Overdue"
    if (diffDays === 0) return "Due today"
    if (diffDays === 1) return "Due tomorrow"
    if (diffDays < 7) return `${diffDays} days`
    return `${Math.ceil(diffDays / 7)} week${Math.ceil(diffDays / 7) > 1 ? "s" : ""}`
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Upcoming Assignments</CardTitle>
        <CardDescription>Your assignments prioritized by AI analysis</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {assignments
            .filter((a) => a.status !== "completed")
            .sort((a, b) => {
              const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
              const aPriority = priorityOrder[a.priority]
              const bPriority = priorityOrder[b.priority]
              if (aPriority !== bPriority) return bPriority - aPriority
              return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
            })
            .map((assignment) => {
              const PriorityIcon = priorityIcons[assignment.priority as keyof typeof priorityIcons]
              const timeLeft = getTimeLeft(assignment.dueDate)

              return (
                <div
                  key={assignment.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-card/50 hover:bg-card/80 transition-colors"
                >
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                      <PriorityIcon className="h-4 w-4 text-muted-foreground" />
                      <h3 className="font-medium text-balance">{assignment.title}</h3>
                      <Badge variant={priorityColors[assignment.priority as keyof typeof priorityColors]}>
                        {assignment.priority}
                      </Badge>
                      {assignment.status === "in_progress" && (
                        <Badge variant="outline" className="text-blue-600">
                          In Progress
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{assignment.course}</span>
                      <span>•</span>
                      <span>Due in {timeLeft}</span>
                      <span>•</span>
                      <span>{assignment.estimatedHours}h estimated</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Progress value={assignment.progress} className="flex-1 h-2" />
                      <span className="text-sm text-muted-foreground w-12">{assignment.progress}%</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 ml-4">
                    {assignment.status === "pending" && (
                      <Button size="sm" onClick={() => handleStatusChange(assignment.id, "in_progress")}>
                        Start
                      </Button>
                    )}
                    {assignment.status === "in_progress" && (
                      <Button size="sm" variant="outline">
                        Continue
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleStatusChange(assignment.id, "completed")}>
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )
            })}
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
          <Button variant="outline" className="w-full bg-transparent">
            View All Assignments
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
