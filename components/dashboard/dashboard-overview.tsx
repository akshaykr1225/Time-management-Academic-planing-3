"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, Clock, TrendingUp, AlertTriangle, Calendar, Target, Brain, CheckCircle2 } from "lucide-react"
import { UpcomingAssignments } from "./upcoming-assignments"
import { WeeklySchedule } from "./weekly-schedule"
import { StressIndicator } from "./stress-indicator"
import { AIRecommendations } from "./ai-recommendations"

export function DashboardOverview() {
  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-balance">Good morning, Alex!</h1>
          <p className="text-muted-foreground text-pretty">
            You have 3 assignments due this week. Let's tackle them strategically.
          </p>
        </div>
        <Button className="gap-2">
          <Brain className="h-4 w-4" />
          Run AI Analysis
        </Button>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Tasks</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">+2 from last week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Study Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">28.5h</div>
            <p className="text-xs text-muted-foreground">This week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">87%</div>
            <p className="text-xs text-muted-foreground">+5% from last month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stress Level</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">Medium</div>
            <p className="text-xs text-muted-foreground">Manageable workload</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <UpcomingAssignments />
          <WeeklySchedule />
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <StressIndicator />
          <AIRecommendations />

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                <Calendar className="h-4 w-4" />
                Schedule Study Time
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                <Target className="h-4 w-4" />
                Set Weekly Goals
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                <CheckCircle2 className="h-4 w-4" />
                Mark Assignment Complete
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
