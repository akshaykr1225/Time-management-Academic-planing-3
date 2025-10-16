const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export interface User {
  id: number
  email: string
  name: string
  university: string
  major: string
  created_at: string
}

export interface Assignment {
  id: number
  user_id: number
  course_id: number
  title: string
  description: string
  due_date: string
  priority: "low" | "medium" | "high" | "urgent"
  status: "pending" | "in_progress" | "completed"
  estimated_hours: number
  actual_hours: number
  created_at: string
}

export interface Course {
  id: number
  user_id: number
  name: string
  code: string
  credits: number
  instructor: string
  schedule_days: string
  start_time: string
  end_time: string
  semester: string
}

export interface AIResponse {
  success: boolean
  response?: {
    type: string
    message: string
    data: any
    action_items: string[]
  }
  error?: string
  intent?: any
  timestamp: string
}

// API functions
export const api = {
  // User management
  async createUser(userData: Omit<User, "id" | "created_at">) {
    const response = await fetch(`${API_BASE_URL}/users/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    })
    if (!response.ok) throw new Error("Failed to create user")
    return response.json()
  },

  async getUser(userId: number): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}`)
    if (!response.ok) throw new Error("Failed to get user")
    return response.json()
  },

  // Assignment management
  async createAssignment(
    userId: number,
    assignmentData: Omit<Assignment, "id" | "user_id" | "created_at" | "actual_hours">,
  ) {
    const response = await fetch(`${API_BASE_URL}/assignments/?user_id=${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(assignmentData),
    })
    if (!response.ok) throw new Error("Failed to create assignment")
    return response.json()
  },

  async getUserAssignments(userId: number): Promise<Assignment[]> {
    const response = await fetch(`${API_BASE_URL}/assignments/${userId}`)
    if (!response.ok) throw new Error("Failed to get assignments")
    return response.json()
  },

  async updateAssignmentPriority(assignmentId: number, priority: string) {
    const response = await fetch(`${API_BASE_URL}/assignments/${assignmentId}/priority?priority=${priority}`, {
      method: "PUT",
    })
    if (!response.ok) throw new Error("Failed to update assignment priority")
    return response.json()
  },

  // Course management
  async createCourse(userId: number, courseData: Omit<Course, "id" | "user_id">) {
    const response = await fetch(`${API_BASE_URL}/courses/?user_id=${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(courseData),
    })
    if (!response.ok) throw new Error("Failed to create course")
    return response.json()
  },

  async getUserCourses(userId: number): Promise<Course[]> {
    const response = await fetch(`${API_BASE_URL}/courses/${userId}`)
    if (!response.ok) throw new Error("Failed to get courses")
    return response.json()
  },

  // Dashboard data
  async getDashboardData(userId: number) {
    const response = await fetch(`${API_BASE_URL}/dashboard/${userId}`)
    if (!response.ok) throw new Error("Failed to get dashboard data")
    return response.json()
  },

  // AI Chat
  async chatWithAI(userId: number, message: string, context?: any): Promise<AIResponse> {
    const response = await fetch(`${API_BASE_URL}/chat/${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, context }),
    })
    if (!response.ok) throw new Error("Failed to chat with AI")
    return response.json()
  },

  // AI Statistics
  async getAIStats(userId: number) {
    const response = await fetch(`${API_BASE_URL}/ai/stats/${userId}`)
    if (!response.ok) throw new Error("Failed to get AI stats")
    return response.json()
  },

  // Proactive monitoring
  async triggerProactiveCheck(userId: number) {
    const response = await fetch(`${API_BASE_URL}/ai/proactive-check/${userId}`, {
      method: "POST",
    })
    if (!response.ok) throw new Error("Failed to trigger proactive check")
    return response.json()
  },
}
