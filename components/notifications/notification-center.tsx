"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Bell, Clock, AlertTriangle, CheckCircle, Settings, X } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

interface Notification {
  id: string
  title: string
  message: string
  type: "reminder" | "deadline" | "achievement" | "system" | "ai_suggestion"
  priority: "low" | "medium" | "high" | "urgent"
  timestamp: string
  read: boolean
  actionable: boolean
  action_url?: string
  action_text?: string
}

interface NotificationSettings {
  deadline_reminders: boolean
  study_break_reminders: boolean
  ai_suggestions: boolean
  achievement_notifications: boolean
  email_notifications: boolean
  push_notifications: boolean
  reminder_advance_days: number
  quiet_hours_start: string
  quiet_hours_end: string
}

const mockNotifications: Notification[] = [
  {
    id: "1",
    title: "Assignment Due Soon",
    message: "Your Database Report is due in 2 days. You're 60% complete.",
    type: "deadline",
    priority: "urgent",
    timestamp: "2024-01-15T10:30:00",
    read: false,
    actionable: true,
    action_url: "/assignments/1",
    action_text: "Continue Working",
  },
  {
    id: "2",
    title: "Study Break Recommended",
    message: "You've been studying for 2 hours. Take a 15-minute break to maintain focus.",
    type: "reminder",
    priority: "medium",
    timestamp: "2024-01-15T14:00:00",
    read: false,
    actionable: true,
    action_text: "Start Break",
  },
  {
    id: "3",
    title: "AI Suggestion",
    message: "I found 3 hours of free time tomorrow morning - perfect for your ML project!",
    type: "ai_suggestion",
    priority: "medium",
    timestamp: "2024-01-15T09:15:00",
    read: true,
    actionable: true,
    action_text: "Schedule Time",
  },
  {
    id: "4",
    title: "Achievement Unlocked!",
    message: "Congratulations! You've completed 5 assignments this month.",
    type: "achievement",
    priority: "low",
    timestamp: "2024-01-14T18:00:00",
    read: true,
    actionable: false,
  },
  {
    id: "5",
    title: "Weekly Schedule Ready",
    message: "Your optimized study schedule for next week is ready for review.",
    type: "system",
    priority: "medium",
    timestamp: "2024-01-14T12:00:00",
    read: false,
    actionable: true,
    action_url: "/schedule",
    action_text: "View Schedule",
  },
]

const defaultSettings: NotificationSettings = {
  deadline_reminders: true,
  study_break_reminders: true,
  ai_suggestions: true,
  achievement_notifications: true,
  email_notifications: false,
  push_notifications: true,
  reminder_advance_days: 3,
  quiet_hours_start: "22:00",
  quiet_hours_end: "08:00",
}

const notificationIcons = {
  reminder: Clock,
  deadline: AlertTriangle,
  achievement: CheckCircle,
  system: Bell,
  ai_suggestion: Bell,
}

const priorityColors = {
  urgent: "bg-red-100 text-red-800 border-red-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  medium: "bg-blue-100 text-blue-800 border-blue-200",
  low: "bg-gray-100 text-gray-800 border-gray-200",
}

export function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications)
  const [settings, setSettings] = useState<NotificationSettings>(defaultSettings)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const unreadCount = notifications.filter((n) => !n.read).length

  const markAsRead = (id: string) => {
    setNotifications(
      notifications.map((notification) => (notification.id === id ? { ...notification, read: true } : notification)),
    )
  }

  const markAllAsRead = () => {
    setNotifications(notifications.map((notification) => ({ ...notification, read: true })))
  }

  const deleteNotification = (id: string) => {
    setNotifications(notifications.filter((notification) => notification.id !== id))
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffTime = now.getTime() - date.getTime()
    const diffMinutes = Math.floor(diffTime / (1000 * 60))
    const diffHours = Math.floor(diffMinutes / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMinutes < 60) return `${diffMinutes}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  const unreadNotifications = notifications.filter((n) => !n.read)
  const readNotifications = notifications.filter((n) => n.read)
  const urgentNotifications = notifications.filter((n) => n.priority === "urgent")

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {unreadCount}
                </Badge>
              )}
            </CardTitle>
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <Button variant="outline" size="sm" onClick={markAllAsRead}>
                  Mark All Read
                </Button>
              )}
              <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Settings className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Notification Settings</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h4 className="font-medium">Notification Types</h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="deadline_reminders">Deadline Reminders</Label>
                          <Switch
                            id="deadline_reminders"
                            checked={settings.deadline_reminders}
                            onCheckedChange={(checked) => setSettings({ ...settings, deadline_reminders: checked })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label htmlFor="study_break_reminders">Study Break Reminders</Label>
                          <Switch
                            id="study_break_reminders"
                            checked={settings.study_break_reminders}
                            onCheckedChange={(checked) => setSettings({ ...settings, study_break_reminders: checked })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label htmlFor="ai_suggestions">AI Suggestions</Label>
                          <Switch
                            id="ai_suggestions"
                            checked={settings.ai_suggestions}
                            onCheckedChange={(checked) => setSettings({ ...settings, ai_suggestions: checked })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label htmlFor="achievement_notifications">Achievement Notifications</Label>
                          <Switch
                            id="achievement_notifications"
                            checked={settings.achievement_notifications}
                            onCheckedChange={(checked) =>
                              setSettings({ ...settings, achievement_notifications: checked })
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-medium">Delivery Methods</h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="push_notifications">Push Notifications</Label>
                          <Switch
                            id="push_notifications"
                            checked={settings.push_notifications}
                            onCheckedChange={(checked) => setSettings({ ...settings, push_notifications: checked })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label htmlFor="email_notifications">Email Notifications</Label>
                          <Switch
                            id="email_notifications"
                            checked={settings.email_notifications}
                            onCheckedChange={(checked) => setSettings({ ...settings, email_notifications: checked })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-medium">Timing</h4>
                      <div className="space-y-3">
                        <div>
                          <Label htmlFor="reminder_advance_days">Reminder Advance (days)</Label>
                          <input
                            id="reminder_advance_days"
                            type="number"
                            min="1"
                            max="7"
                            value={settings.reminder_advance_days}
                            onChange={(e) =>
                              setSettings({ ...settings, reminder_advance_days: Number.parseInt(e.target.value) })
                            }
                            className="w-full mt-1 px-3 py-2 border rounded-md"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="quiet_hours_start">Quiet Hours Start</Label>
                            <input
                              id="quiet_hours_start"
                              type="time"
                              value={settings.quiet_hours_start}
                              onChange={(e) => setSettings({ ...settings, quiet_hours_start: e.target.value })}
                              className="w-full mt-1 px-3 py-2 border rounded-md"
                            />
                          </div>
                          <div>
                            <Label htmlFor="quiet_hours_end">Quiet Hours End</Label>
                            <input
                              id="quiet_hours_end"
                              type="time"
                              value={settings.quiet_hours_end}
                              onChange={(e) => setSettings({ ...settings, quiet_hours_end: e.target.value })}
                              className="w-full mt-1 px-3 py-2 border rounded-md"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All ({notifications.length})</TabsTrigger>
              <TabsTrigger value="unread">Unread ({unreadNotifications.length})</TabsTrigger>
              <TabsTrigger value="urgent">Urgent ({urgentNotifications.length})</TabsTrigger>
              <TabsTrigger value="read">Read ({readNotifications.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-3">
              {notifications.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No notifications</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <NotificationCard
                    key={notification.id}
                    notification={notification}
                    onMarkAsRead={markAsRead}
                    onDelete={deleteNotification}
                    formatTimestamp={formatTimestamp}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="unread" className="space-y-3">
              {unreadNotifications.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  onMarkAsRead={markAsRead}
                  onDelete={deleteNotification}
                  formatTimestamp={formatTimestamp}
                />
              ))}
            </TabsContent>

            <TabsContent value="urgent" className="space-y-3">
              {urgentNotifications.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  onMarkAsRead={markAsRead}
                  onDelete={deleteNotification}
                  formatTimestamp={formatTimestamp}
                />
              ))}
            </TabsContent>

            <TabsContent value="read" className="space-y-3">
              {readNotifications.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  onMarkAsRead={markAsRead}
                  onDelete={deleteNotification}
                  formatTimestamp={formatTimestamp}
                />
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

function NotificationCard({
  notification,
  onMarkAsRead,
  onDelete,
  formatTimestamp,
}: {
  notification: Notification
  onMarkAsRead: (id: string) => void
  onDelete: (id: string) => void
  formatTimestamp: (timestamp: string) => string
}) {
  const IconComponent = notificationIcons[notification.type]

  return (
    <div
      className={`p-4 rounded-lg border ${
        notification.read ? "bg-card/30" : "bg-card border-l-4 border-l-primary"
      } space-y-3`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          <div className="p-2 rounded-lg bg-muted">
            <IconComponent className="h-4 w-4" />
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <h4 className={`font-medium text-sm ${!notification.read ? "font-semibold" : ""}`}>
                {notification.title}
              </h4>
              <Badge className={priorityColors[notification.priority]} variant="outline">
                {notification.priority}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{notification.message}</p>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>{formatTimestamp(notification.timestamp)}</span>
              <Badge variant="outline" className="text-xs">
                {notification.type.replace("_", " ")}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!notification.read && (
            <Button variant="ghost" size="sm" onClick={() => onMarkAsRead(notification.id)}>
              Mark Read
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => onDelete(notification.id)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {notification.actionable && (
        <div className="flex justify-end">
          <Button size="sm" variant="outline">
            {notification.action_text || "Take Action"}
          </Button>
        </div>
      )}
    </div>
  )
}
