"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Menu, Search, Bell, User, Zap } from "lucide-react"

interface HeaderProps {
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 dark:border-gray-800 bg-card/50 px-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onMenuClick} className="h-8 w-8 p-0">
          <Menu className="h-4 w-4" />
        </Button>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search assignments, courses..." className="w-80 pl-10" />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* AI Status */}
        <div className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1">
          <Zap className="h-4 w-4 text-primary pulse-glow" />
          <span className="text-sm font-medium text-primary">AI Active</span>
        </div>

        {/* Notifications */}
        <Button variant="ghost" size="sm" className="relative h-8 w-8 p-0">
          <Bell className="h-4 w-4" />
          <Badge className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 text-xs">3</Badge>
        </Button>

        {/* User Menu */}
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <User className="h-4 w-4" />
        </Button>
      </div>
    </header>
  )
}
