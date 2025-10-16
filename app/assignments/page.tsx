"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { AssignmentManager } from "@/components/assignments/assignment-manager"

export default function AssignmentsPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Assignments</h1>
          <p className="text-muted-foreground">
            Manage your assignments, track progress, and get AI-powered prioritization
          </p>
        </div>
        <AssignmentManager />
      </div>
    </DashboardLayout>
  )
}
