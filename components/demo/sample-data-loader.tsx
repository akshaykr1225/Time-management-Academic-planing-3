"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { BookOpen, Calendar, Plus, CheckCircle } from "lucide-react"
import { api } from "@/lib/api"

export function SampleDataLoader() {
  const [isLoading, setIsLoading] = useState(false)
  const [dataLoaded, setDataLoaded] = useState(false)
  const [userId] = useState(1) // Demo user ID

  const loadSampleData = async () => {
    setIsLoading(true)
    try {
      console.log("[v0] Loading sample data for user:", userId)

      // Sample courses
      const courses = [
        {
          name: "Database Systems",
          code: "CS 4320",
          credits: 3,
          instructor: "Dr. Smith",
          schedule_days: "MWF",
          start_time: "10:00",
          end_time: "11:00",
          semester: "Fall 2024",
        },
        {
          name: "Machine Learning",
          code: "CS 4350",
          credits: 3,
          instructor: "Dr. Johnson",
          schedule_days: "TTh",
          start_time: "14:00",
          end_time: "15:30",
          semester: "Fall 2024",
        },
        {
          name: "Software Engineering",
          code: "CS 4330",
          credits: 3,
          instructor: "Dr. Brown",
          schedule_days: "MWF",
          start_time: "13:00",
          end_time: "14:00",
          semester: "Fall 2024",
        },
      ]

      // Create courses first
      const createdCourses = []
      for (const course of courses) {
        try {
          const createdCourse = await api.createCourse(userId, course)
          createdCourses.push(createdCourse)
          console.log("[v0] Created course:", createdCourse.name)
        } catch (error) {
          console.log("[v0] Course might already exist:", course.name)
        }
      }

      // Sample assignments
      const assignments = [
        {
          course_id: 1,
          title: "Database Design Project",
          description: "Design and implement a relational database for a library management system",
          due_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days from now
          priority: "high",
          estimated_hours: 15,
        },
        {
          course_id: 2,
          title: "ML Algorithm Implementation",
          description: "Implement and compare different classification algorithms",
          due_date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days from now
          priority: "medium",
          estimated_hours: 20,
        },
        {
          course_id: 3,
          title: "Software Requirements Document",
          description: "Write comprehensive requirements document for team project",
          due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
          priority: "medium",
          estimated_hours: 8,
        },
        {
          course_id: 1,
          title: "SQL Query Optimization",
          description: "Optimize complex SQL queries for better performance",
          due_date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days from now
          priority: "low",
          estimated_hours: 6,
        },
        {
          course_id: 2,
          title: "Final ML Project",
          description: "Complete machine learning project with real-world dataset",
          due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days from now
          priority: "urgent",
          estimated_hours: 25,
        },
      ]

      // Create assignments
      for (const assignment of assignments) {
        try {
          const createdAssignment = await api.createAssignment(userId, assignment)
          console.log("[v0] Created assignment:", createdAssignment.title)
        } catch (error) {
          console.log("[v0] Assignment might already exist:", assignment.title)
        }
      }

      setDataLoaded(true)
      console.log("[v0] Sample data loading completed")
    } catch (error) {
      console.error("[v0] Error loading sample data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Demo Data Setup
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Load sample courses and assignments to test the AI assistant's capabilities.
          </p>

          {!dataLoaded ? (
            <Button onClick={loadSampleData} disabled={isLoading} className="w-full">
              {isLoading ? "Loading Sample Data..." : "Load Sample Data"}
            </Button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Sample data loaded successfully!</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    <span className="font-medium">Courses Added:</span>
                  </div>
                  <div className="space-y-1 ml-6">
                    <Badge variant="outline">Database Systems</Badge>
                    <Badge variant="outline">Machine Learning</Badge>
                    <Badge variant="outline">Software Engineering</Badge>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span className="font-medium">Assignments Added:</span>
                  </div>
                  <div className="space-y-1 ml-6">
                    <Badge variant="outline">5 assignments</Badge>
                    <Badge variant="outline">Various priorities</Badge>
                    <Badge variant="outline">Different due dates</Badge>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  💡 Now try asking the AI: "Analyze my workload and prioritize my assignments" or "Create a study
                  schedule for this week"
                </p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
