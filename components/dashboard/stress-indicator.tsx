"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Brain, TrendingDown, TrendingUp, Minus, Heart, Zap } from "lucide-react"

const stressData = {
  level: "Medium",
  score: 6.2,
  maxScore: 10,
  trend: "stable",
  factors: [
    { name: "Workload", impact: 7, color: "bg-red-500" },
    { name: "Deadlines", impact: 8, color: "bg-orange-500" },
    { name: "Sleep", impact: 4, color: "bg-green-500" },
    { name: "Social", impact: 3, color: "bg-blue-500" },
  ],
  recommendations: [
    "Take 15-minute breaks every hour",
    "Practice deep breathing exercises",
    "Consider extending one deadline",
  ],
}

const trendIcons = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
}

const levelColors = {
  Low: "text-green-500",
  Medium: "text-yellow-500",
  High: "text-red-500",
}

export function StressIndicator() {
  const TrendIcon = trendIcons[stressData.trend as keyof typeof trendIcons]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Brain className="h-5 w-5" />
          Stress Monitor
        </CardTitle>
        <CardDescription>AI-powered stress level analysis</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stress Level */}
        <div className="text-center space-y-2">
          <div className="text-3xl font-bold">
            <span className={levelColors[stressData.level as keyof typeof levelColors]}>{stressData.level}</span>
          </div>
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>
              {stressData.score}/{stressData.maxScore}
            </span>
            <TrendIcon className="h-4 w-4" />
            <span className="capitalize">{stressData.trend}</span>
          </div>
          <Progress value={(stressData.score / stressData.maxScore) * 100} className="h-2" />
        </div>

        {/* Stress Factors */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Contributing Factors</h4>
          {stressData.factors.map((factor) => (
            <div key={factor.name} className="flex items-center justify-between">
              <span className="text-sm">{factor.name}</span>
              <div className="flex items-center gap-2">
                <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full ${factor.color} transition-all duration-300`}
                    style={{ width: `${factor.impact * 10}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground w-6">{factor.impact}/10</span>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Quick Relief</h4>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="gap-2 bg-transparent">
              <Heart className="h-4 w-4" />
              Breathe
            </Button>
            <Button variant="outline" size="sm" className="gap-2 bg-transparent">
              <Zap className="h-4 w-4" />
              Break
            </Button>
          </div>
        </div>

        {/* AI Recommendations */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium">AI Suggestions</h4>
          <div className="space-y-1">
            {stressData.recommendations.slice(0, 2).map((rec, index) => (
              <div key={index} className="text-xs text-muted-foreground p-2 bg-muted/50 rounded">
                {rec}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
