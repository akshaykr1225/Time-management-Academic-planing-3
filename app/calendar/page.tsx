"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { CalendarView } from "@/components/calendar/calendar-view"
import { AvailabilityFinder } from "@/components/calendar/availability-finder"

export default function CalendarPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Calendar & Schedule</h1>
          <p className="text-muted-foreground">
            View your schedule, find available study time, and sync with external calendars
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <CalendarView />
          </div>
          <div>
            <AvailabilityFinder />
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
