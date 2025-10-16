"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Play, Pause, RotateCcw, Clock, Coffee, Target } from "lucide-react"
import { cn } from "@/lib/utils"

export default function StudyTimerPage() {
  const [minutes, setMinutes] = useState(25)
  const [seconds, setSeconds] = useState(0)
  const [isActive, setIsActive] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [sessions, setSessions] = useState(0)
  const [customMinutes, setCustomMinutes] = useState(25)

  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(() => {
        if (seconds > 0) {
          setSeconds(seconds - 1)
        } else if (minutes > 0) {
          setMinutes(minutes - 1)
          setSeconds(59)
        } else {
          // Timer finished
          setIsActive(false)
          if (isBreak) {
            setIsBreak(false)
            setMinutes(customMinutes)
            setSeconds(0)
          } else {
            setSessions(sessions + 1)
            setIsBreak(true)
            setMinutes(5) // 5 minute break
            setSeconds(0)
          }
        }
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isActive, minutes, seconds, isBreak, customMinutes, sessions])

  const toggleTimer = () => {
    setIsActive(!isActive)
  }

  const resetTimer = () => {
    setIsActive(false)
    setIsBreak(false)
    setMinutes(customMinutes)
    setSeconds(0)
  }

  const setPresetTime = (mins: number) => {
    setIsActive(false)
    setMinutes(mins)
    setSeconds(0)
    setCustomMinutes(mins)
  }

  const formatTime = (mins: number, secs: number) => {
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-balance">Study Timer</h1>
        <p className="text-muted-foreground text-pretty">
          Use the Pomodoro technique to boost your productivity and focus.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Timer */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="flex items-center justify-center gap-2">
                {isBreak ? <Coffee className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                {isBreak ? "Break Time" : "Focus Time"}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              <div
                className={cn(
                  "text-8xl font-mono font-bold transition-colors",
                  isBreak ? "text-green-500" : "text-blue-500",
                )}
              >
                {formatTime(minutes, seconds)}
              </div>

              <div className="flex justify-center gap-4">
                <Button onClick={toggleTimer} size="lg" className="gap-2" variant={isActive ? "secondary" : "default"}>
                  {isActive ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                  {isActive ? "Pause" : "Start"}
                </Button>

                <Button onClick={resetTimer} size="lg" variant="outline" className="gap-2 bg-transparent">
                  <RotateCcw className="h-5 w-5" />
                  Reset
                </Button>
              </div>

              {/* Progress indicator */}
              <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                <div
                  className={cn(
                    "h-2 rounded-full transition-all duration-1000",
                    isBreak ? "bg-green-500" : "bg-blue-500",
                  )}
                  style={{
                    width: `${((customMinutes * 60 - (minutes * 60 + seconds)) / (customMinutes * 60)) * 100}%`,
                  }}
                ></div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls & Stats */}
        <div className="space-y-6">
          {/* Quick Presets */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Presets</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => setPresetTime(25)}
                variant="outline"
                className="w-full justify-start"
                disabled={isActive}
              >
                25 min - Pomodoro
              </Button>
              <Button
                onClick={() => setPresetTime(15)}
                variant="outline"
                className="w-full justify-start"
                disabled={isActive}
              >
                15 min - Short Focus
              </Button>
              <Button
                onClick={() => setPresetTime(45)}
                variant="outline"
                className="w-full justify-start"
                disabled={isActive}
              >
                45 min - Deep Work
              </Button>
            </CardContent>
          </Card>

          {/* Custom Timer */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Custom Timer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="custom-minutes">Minutes</Label>
                <Input
                  id="custom-minutes"
                  type="number"
                  min="1"
                  max="120"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number.parseInt(e.target.value) || 25)}
                  disabled={isActive}
                />
              </div>
              <Button onClick={() => setPresetTime(customMinutes)} className="w-full" disabled={isActive}>
                Set Timer
              </Button>
            </CardContent>
          </Card>

          {/* Session Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="h-5 w-5" />
                Today's Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-500">{sessions}</div>
                <p className="text-sm text-muted-foreground">Sessions Completed</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
