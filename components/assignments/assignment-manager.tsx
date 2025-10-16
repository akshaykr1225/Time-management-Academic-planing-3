"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BookOpen, Calendar, Clock, Plus, FileText } from "lucide-react"

interface Assignment {
  id: string
  title: string
  description: string
  course: string
  due_date: string
  priority: "low" | "medium" | "high" | "urgent"
  status: "not_started" | "in_progress" | "completed" | "overdue"
  progress: number
  estimated_hours: number
  actual_hours: number
  subtasks: SubTask[]
  difficulty: "easy" | "medium" | "hard"
}

interface SubTask {
  id: string
  title: string
  completed: boolean
  estimated_minutes: number
}

const mockAssignments: Assignment[] = [
  {
    id: "1",
    title: "Database Report",
    description: "Comprehensive analysis of database optimization techniques",
    course: "Database Systems",
    due_date: "2024-01-17T23:59:00",
    priority: "urgent",
    status: "in_progress",
    progress: 60,
    estimated_hours: 8,
    actual_hours: 5,
    difficulty: "hard",
    subtasks: [
      { id: "1a", title: "Research phase", completed: true, estimated_minutes: 120 },
      { id: "1b", title: "Data analysis", completed: true, estimated_minutes: 180 },
      { id: "1c", title: "Write conclusions", completed: false, estimated_minutes: 90 },
      { id: "1d", title: "Final review", completed: false, estimated_minutes: 60 },
    ],
  },
  {
    id: "2",
    title: "ML Project Implementation",
    description: "Build and train a neural network for image classification",
    course: "Machine Learning",
    due_date: "2024-01-22T23:59:00",
    priority: "high",
    status: "in_progress",
    progress: 30,
    estimated_hours: 15,
    actual_hours: 4,
    difficulty: "hard",
    subtasks: [
      { id: "2a", title: "Data preprocessing", completed: true, estimated_minutes: 240 },
      { id: "2b", title: "Model architecture", completed: false, estimated_minutes: 300 },
      { id: "2c", title: "Training pipeline", completed: false, estimated_minutes: 360 },
      { id: "2d", title: "Evaluation & testing", completed: false, estimated_minutes: 180 },
    ],
  },
  {
    id: "3",
    title: "Algorithm Analysis Essay",
    description: "Compare time complexity of sorting algorithms",
    course: "Algorithms",
    due_date: "2024-01-25T23:59:00",
    priority: "medium",
    status: "not_started",
    progress: 0,
    estimated_hours: 6,
    actual_hours: 0,
    difficulty: "medium",
    subtasks: [
      { id: "3a", title: "Literature review", completed: false, estimated_minutes: 150 },
      { id: "3b", title: "Algorithm implementation", completed: false, estimated_minutes: 180 },
      { id: "3c", title: "Performance testing", completed: false, estimated_minutes: 120 },
      { id: "3d", title: "Write analysis", completed: false, estimated_minutes: 90 },
    ],
  },
]

const priorityColors = {
  urgent: "bg-red-100 text-red-800 border-red-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  medium: "bg-blue-100 text-blue-800 border-blue-200",
  low: "bg-gray-100 text-gray-800 border-gray-200",
}

const statusColors = {
  not_started: "bg-gray-100 text-gray-800",
  in_progress: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  overdue: "bg-red-100 text-red-800",
}

export function AssignmentManager() {
  const [assignments, setAssignments] = useState<Assignment[]>(mockAssignments)
  const [isAddAssignmentOpen, setIsAddAssignmentOpen] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null)
  const [newAssignment, setNewAssignment] = useState({
    title: "",
    description: "",
    course: "",
    due_date: "",
    priority: "medium" as Assignment["priority"],
    estimated_hours: 1,
    difficulty: "medium" as Assignment["difficulty"],
  })

  const formatDueDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = date.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return "Overdue"
    if (diffDays === 0) return "Due today"
    if (diffDays === 1) return "Due tomorrow"
    return `Due in ${diffDays} days`
  }

  const handleAddAssignment = () => {
    const assignment: Assignment = {
      id: Date.now().toString(),
      ...newAssignment,
      status: "not_started",
      progress: 0,
      actual_hours: 0,
      subtasks: [],
    }
    setAssignments([...assignments, assignment])
    setNewAssignment({
      title: "",
      description: "",
      course: "",
      due_date: "",
      priority: "medium",
      estimated_hours: 1,
      difficulty: "medium",
    })
    setIsAddAssignmentOpen(false)
  }

  const toggleSubtask = (assignmentId: string, subtaskId: string) => {
    setAssignments(
      assignments.map((assignment) => {
        if (assignment.id === assignmentId) {
          const updatedSubtasks = assignment.subtasks.map((subtask) =>
            subtask.id === subtaskId ? { ...subtask, completed: !subtask.completed } : subtask,
          )
          const completedSubtasks = updatedSubtasks.filter((st) => st.completed).length
          const progress = (completedSubtasks / updatedSubtasks.length) * 100

          return {
            ...assignment,
            subtasks: updatedSubtasks,
            progress: Math.round(progress),
            status: progress === 100 ? ("completed" as const) : ("in_progress" as const),
          }
        }
        return assignment
      }),
    )
  }

  const urgentAssignments = assignments.filter((a) => a.priority === "urgent" || a.status === "overdue")
  const inProgressAssignments = assignments.filter((a) => a.status === "in_progress")
  const completedAssignments = assignments.filter((a) => a.status === "completed")

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Assignment Manager
            </CardTitle>
            <Dialog open={isAddAssignmentOpen} onOpenChange={setIsAddAssignmentOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Assignment
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Add New Assignment</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      value={newAssignment.title}
                      onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })}
                      placeholder="Assignment title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="course">Course</Label>
                    <Input
                      id="course"
                      value={newAssignment.course}
                      onChange={(e) => setNewAssignment({ ...newAssignment, course: e.target.value })}
                      placeholder="Course name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={newAssignment.description}
                      onChange={(e) => setNewAssignment({ ...newAssignment, description: e.target.value })}
                      placeholder="Assignment description"
                    />
                  </div>
                  <div>
                    <Label htmlFor="due_date">Due Date</Label>
                    <Input
                      id="due_date"
                      type="datetime-local"
                      value={newAssignment.due_date}
                      onChange={(e) => setNewAssignment({ ...newAssignment, due_date: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="priority">Priority</Label>
                      <Select
                        value={newAssignment.priority}
                        onValueChange={(value: Assignment["priority"]) =>
                          setNewAssignment({ ...newAssignment, priority: value })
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
                    <div>
                      <Label htmlFor="estimated_hours">Est. Hours</Label>
                      <Input
                        id="estimated_hours"
                        type="number"
                        min="1"
                        value={newAssignment.estimated_hours}
                        onChange={(e) =>
                          setNewAssignment({ ...newAssignment, estimated_hours: Number.parseInt(e.target.value) })
                        }
                      />
                    </div>
                  </div>
                  <Button onClick={handleAddAssignment} className="w-full">
                    Add Assignment
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All ({assignments.length})</TabsTrigger>
              <TabsTrigger value="urgent">Urgent ({urgentAssignments.length})</TabsTrigger>
              <TabsTrigger value="progress">In Progress ({inProgressAssignments.length})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({completedAssignments.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              {assignments.map((assignment) => (
                <AssignmentCard
                  key={assignment.id}
                  assignment={assignment}
                  onToggleSubtask={toggleSubtask}
                  onSelect={setSelectedAssignment}
                />
              ))}
            </TabsContent>

            <TabsContent value="urgent" className="space-y-4">
              {urgentAssignments.map((assignment) => (
                <AssignmentCard
                  key={assignment.id}
                  assignment={assignment}
                  onToggleSubtask={toggleSubtask}
                  onSelect={setSelectedAssignment}
                />
              ))}
            </TabsContent>

            <TabsContent value="progress" className="space-y-4">
              {inProgressAssignments.map((assignment) => (
                <AssignmentCard
                  key={assignment.id}
                  assignment={assignment}
                  onToggleSubtask={toggleSubtask}
                  onSelect={setSelectedAssignment}
                />
              ))}
            </TabsContent>

            <TabsContent value="completed" className="space-y-4">
              {completedAssignments.map((assignment) => (
                <AssignmentCard
                  key={assignment.id}
                  assignment={assignment}
                  onToggleSubtask={toggleSubtask}
                  onSelect={setSelectedAssignment}
                />
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Assignment Detail Modal */}
      {selectedAssignment && (
        <Dialog open={!!selectedAssignment} onOpenChange={() => setSelectedAssignment(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedAssignment.title}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Badge className={priorityColors[selectedAssignment.priority]}>{selectedAssignment.priority}</Badge>
                <Badge className={statusColors[selectedAssignment.status]}>
                  {selectedAssignment.status.replace("_", " ")}
                </Badge>
                <span className="text-sm text-muted-foreground">{formatDueDate(selectedAssignment.due_date)}</span>
              </div>

              <div>
                <h4 className="font-medium mb-2">Progress</h4>
                <Progress value={selectedAssignment.progress} className="mb-2" />
                <p className="text-sm text-muted-foreground">{selectedAssignment.progress}% complete</p>
              </div>

              <div>
                <h4 className="font-medium mb-2">Subtasks</h4>
                <div className="space-y-2">
                  {selectedAssignment.subtasks.map((subtask) => (
                    <div key={subtask.id} className="flex items-center gap-3 p-2 rounded border">
                      <input
                        type="checkbox"
                        checked={subtask.completed}
                        onChange={() => toggleSubtask(selectedAssignment.id, subtask.id)}
                        className="rounded"
                      />
                      <span className={subtask.completed ? "line-through text-muted-foreground" : ""}>
                        {subtask.title}
                      </span>
                      <span className="text-xs text-muted-foreground ml-auto">{subtask.estimated_minutes}min</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-1">Time Tracking</h4>
                  <p className="text-sm text-muted-foreground">
                    {selectedAssignment.actual_hours}h / {selectedAssignment.estimated_hours}h estimated
                  </p>
                </div>
                <div>
                  <h4 className="font-medium mb-1">Difficulty</h4>
                  <Badge variant="outline">{selectedAssignment.difficulty}</Badge>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

function AssignmentCard({
  assignment,
  onToggleSubtask,
  onSelect,
}: {
  assignment: Assignment
  onToggleSubtask: (assignmentId: string, subtaskId: string) => void
  onSelect: (assignment: Assignment) => void
}) {
  const formatDueDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = date.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return "Overdue"
    if (diffDays === 0) return "Due today"
    if (diffDays === 1) return "Due tomorrow"
    return `Due in ${diffDays} days`
  }

  return (
    <div className="p-4 rounded-lg border bg-card/30 space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-medium">{assignment.title}</h3>
            <Badge className={priorityColors[assignment.priority]} variant="outline">
              {assignment.priority}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mb-2">{assignment.course}</p>
          <p className="text-sm text-muted-foreground">{assignment.description}</p>
        </div>
        <div className="text-right space-y-1">
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {formatDueDate(assignment.due_date)}
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            {assignment.actual_hours}h / {assignment.estimated_hours}h
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Progress</span>
          <span className="text-sm text-muted-foreground">{assignment.progress}%</span>
        </div>
        <Progress value={assignment.progress} />
      </div>

      <div className="flex items-center justify-between">
        <Badge className={statusColors[assignment.status]} variant="outline">
          {assignment.status.replace("_", " ")}
        </Badge>
        <Button variant="outline" size="sm" onClick={() => onSelect(assignment)}>
          <FileText className="h-4 w-4 mr-2" />
          View Details
        </Button>
      </div>
    </div>
  )
}
