"use client"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, BookOpen, Calendar, BarChart3, Settings, Brain, Clock, Bell } from "lucide-react"

interface SidebarProps {
  isOpen: boolean
  onToggle: () => void
}

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Assignments", href: "/assignments", icon: BookOpen },
  { name: "Calendar", href: "/calendar", icon: Calendar },
  { name: "Notifications", href: "/notifications", icon: Bell },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
]

const quickActions = [
  { name: "Study Timer", href: "/study-timer", icon: Clock, color: "text-blue-400" },
  { name: "AI Chat", href: "/ai-chat", icon: Brain, color: "text-green-400" },
]

export function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const pathname = usePathname()

  return (
    <div
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex flex-col bg-card border-r border-gray-200 dark:border-gray-800 transition-all duration-300",
        isOpen ? "w-64" : "w-16",
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Brain className="h-5 w-5 text-primary-foreground" />
          </div>
          {isOpen && (
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">StudyMind</span>
              <span className="text-xs text-muted-foreground">AI Assistant</span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2 py-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link key={item.name} href={item.href}>
              <Button
                variant={isActive ? "secondary" : "ghost"}
                className={cn("w-full justify-start gap-3 h-10", !isOpen && "px-2")}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {isOpen && <span className="text-sm">{item.name}</span>}
              </Button>
            </Link>
          )
        })}

        {isOpen && (
          <>
            <div className="px-3 py-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Quick Actions</h3>
            </div>

            {quickActions.map((action) => {
              const isActive = pathname === action.href
              return (
                <Link key={action.name} href={action.href}>
                  <Button variant={isActive ? "secondary" : "ghost"} className="w-full justify-start gap-3 h-10">
                    <action.icon className={cn("h-5 w-5 flex-shrink-0", action.color)} />
                    <span className="text-sm">{action.name}</span>
                  </Button>
                </Link>
              )
            })}
          </>
        )}
      </nav>

      {/* Settings */}
      <div className="border-t border-gray-200 dark:border-gray-800 p-2">
        <Button variant="ghost" className={cn("w-full justify-start gap-3 h-10", !isOpen && "px-2")}>
          <Settings className="h-5 w-5 flex-shrink-0" />
          {isOpen && <span className="text-sm">Settings</span>}
        </Button>
      </div>
    </div>
  )
}
