// Simple in-memory data store for assignments and study sessions
// In a real app, this would be replaced with a database

export interface Assignment {
  id: number
  title: string
  course: string
  dueDate: string
  priority: "urgent" | "high" | "medium" | "low"
  progress: number
  estimatedHours: number
  status: "pending" | "in_progress" | "completed"
  createdAt: string
  updatedAt: string
}

export interface StudySession {
  id: number
  assignmentId: number
  date: string
  startTime: string
  endTime: string
  duration: number
  completed: boolean
  notes?: string
}

export interface StudyGoal {
  id: number
  title: string
  targetHours: number
  currentHours: number
  deadline: string
  completed: boolean
}

class DataStore {
  private assignments: Assignment[] = [
    {
      id: 1,
      title: "Machine Learning Final Project",
      course: "CS 4641",
      dueDate: "2024-03-15",
      priority: "urgent",
      progress: 65,
      estimatedHours: 8,
      status: "in_progress",
      createdAt: "2024-03-01",
      updatedAt: "2024-03-12",
    },
    {
      id: 2,
      title: "Database Design Report",
      course: "CS 3750",
      dueDate: "2024-03-18",
      priority: "high",
      progress: 30,
      estimatedHours: 6,
      status: "pending",
      createdAt: "2024-03-02",
      updatedAt: "2024-03-10",
    },
    {
      id: 3,
      title: "Linear Algebra Problem Set",
      course: "MATH 2605",
      dueDate: "2024-03-20",
      priority: "medium",
      progress: 0,
      estimatedHours: 4,
      status: "pending",
      createdAt: "2024-03-05",
      updatedAt: "2024-03-05",
    },
    {
      id: 4,
      title: "Ethics in Computing Essay",
      course: "CS 4001",
      dueDate: "2024-03-22",
      priority: "low",
      progress: 15,
      estimatedHours: 3,
      status: "pending",
      createdAt: "2024-03-03",
      updatedAt: "2024-03-08",
    },
  ]

  private studySessions: StudySession[] = [
    {
      id: 1,
      assignmentId: 1,
      date: "2024-03-13",
      startTime: "14:00",
      endTime: "16:00",
      duration: 2,
      completed: true,
      notes: "Worked on data preprocessing and feature engineering",
    },
    {
      id: 2,
      assignmentId: 1,
      date: "2024-03-14",
      startTime: "10:00",
      endTime: "12:00",
      duration: 2,
      completed: false,
      notes: "Planned to work on model training",
    },
  ]

  private studyGoals: StudyGoal[] = [
    {
      id: 1,
      title: "Complete ML Project",
      targetHours: 8,
      currentHours: 5.2,
      deadline: "2024-03-15",
      completed: false,
    },
  ]

  // Assignment methods
  getAssignments(): Assignment[] {
    return [...this.assignments]
  }

  getAssignment(id: number): Assignment | undefined {
    return this.assignments.find((a) => a.id === id)
  }

  addAssignment(assignment: Omit<Assignment, "id" | "createdAt" | "updatedAt">): Assignment {
    const newAssignment: Assignment = {
      ...assignment,
      id: Math.max(...this.assignments.map((a) => a.id), 0) + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    this.assignments.push(newAssignment)
    return newAssignment
  }

  updateAssignment(id: number, updates: Partial<Assignment>): Assignment | null {
    const index = this.assignments.findIndex((a) => a.id === id)
    if (index === -1) return null

    this.assignments[index] = {
      ...this.assignments[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }
    return this.assignments[index]
  }

  deleteAssignment(id: number): boolean {
    const index = this.assignments.findIndex((a) => a.id === id)
    if (index === -1) return false

    this.assignments.splice(index, 1)
    // Also remove related study sessions
    this.studySessions = this.studySessions.filter((s) => s.assignmentId !== id)
    return true
  }

  // Study session methods
  getStudySessions(): StudySession[] {
    return [...this.studySessions]
  }

  getStudySessionsForAssignment(assignmentId: number): StudySession[] {
    return this.studySessions.filter((s) => s.assignmentId === assignmentId)
  }

  addStudySession(session: Omit<StudySession, "id">): StudySession {
    const newSession: StudySession = {
      ...session,
      id: Math.max(...this.studySessions.map((s) => s.id), 0) + 1,
    }
    this.studySessions.push(newSession)
    return newSession
  }

  updateStudySession(id: number, updates: Partial<StudySession>): StudySession | null {
    const index = this.studySessions.findIndex((s) => s.id === id)
    if (index === -1) return null

    this.studySessions[index] = { ...this.studySessions[index], ...updates }
    return this.studySessions[index]
  }

  // Analysis methods
  getWorkloadAnalysis() {
    const assignments = this.getAssignments()
    const urgentTasks = assignments.filter((a) => a.priority === "urgent" && a.status !== "completed")
    const highPriorityTasks = assignments.filter((a) => a.priority === "high" && a.status !== "completed")
    const totalHours = assignments.reduce((sum, a) => sum + (a.estimatedHours * (100 - a.progress)) / 100, 0)

    return {
      totalAssignments: assignments.length,
      urgentTasks: urgentTasks.length,
      highPriorityTasks: highPriorityTasks.length,
      totalRemainingHours: Math.round(totalHours * 10) / 10,
      completionRate: Math.round(
        (assignments.filter((a) => a.status === "completed").length / assignments.length) * 100,
      ),
      assignments: assignments,
    }
  }

  generateSchedule() {
    const assignments = this.getAssignments()
    const pendingAssignments = assignments
      .filter((a) => a.status !== "completed")
      .sort((a, b) => {
        const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
        const aPriority = priorityOrder[a.priority]
        const bPriority = priorityOrder[b.priority]

        if (aPriority !== bPriority) return bPriority - aPriority
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      })

    const schedule = []
    const today = new Date()

    for (let i = 0; i < Math.min(5, pendingAssignments.length); i++) {
      const assignment = pendingAssignments[i]
      const remainingHours = (assignment.estimatedHours * (100 - assignment.progress)) / 100
      const daysUntilDue = Math.ceil((new Date(assignment.dueDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

      schedule.push({
        id: assignment.id,
        assignment: assignment.title,
        course: assignment.course,
        priority: assignment.priority,
        remainingHours: Math.round(remainingHours * 10) / 10,
        daysUntilDue,
        recommendedDailyHours: Math.max(0.5, Math.round((remainingHours / Math.max(1, daysUntilDue)) * 10) / 10),
        dueDate: assignment.dueDate,
      })
    }

    return schedule
  }
}

// Export singleton instance
export const dataStore = new DataStore()
