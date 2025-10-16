"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { NotificationCenter } from "@/components/notifications/notification-center"

export default function NotificationsPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">Stay updated with reminders, deadlines, and AI suggestions</p>
        </div>
        <NotificationCenter />
      </div>
    </DashboardLayout>
  )
}
