"use client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Send, Bot, User, AlertCircle, CheckCircle, Clock, BookOpen } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useState, useRef, useEffect } from "react"

const initialMessages = [
  {
    id: "1",
    content:
      "Hi! I'm your AI academic assistant. I can analyze your workload, prioritize your assignments, and create optimal study schedules. I can help with:\n\n📚 **Assignment Prioritization** - Tell me about your assignments and I'll rank them by importance\n📅 **Study Scheduling** - I'll create personalized study schedules based on your workload\n🧠 **Study Techniques** - Get specific advice for different subjects and topics\n📊 **Academic Analysis** - Comprehensive analysis of your academic performance\n💡 **Study Questions** - Ask me about any academic topic for detailed explanations\n\nWhat would you like to work on today?",
    role: "assistant" as const,
  },
]

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
}

export function AIChatInterface() {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: "user",
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    // Create abort controller for this request
    abortControllerRef.current = new AbortController()

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
        }),
        signal: abortControllerRef.current.signal,
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "",
        role: "assistant",
      }

      setMessages((prev) => [...prev, assistantMessage])

      // Handle streaming response
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          setMessages((prev) => {
            const newMessages = [...prev]
            const lastMessage = newMessages[newMessages.length - 1]
            if (lastMessage.role === "assistant") {
              lastMessage.content += chunk
            }
            return newMessages
          })
        }
      }
    } catch (error: any) {
      if (error.name !== "AbortError") {
        console.error("Chat error:", error)
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: "Sorry, I encountered an error. Please try again.",
          role: "assistant",
        }
        setMessages((prev) => [...prev, errorMessage])
      }
    } finally {
      setIsLoading(false)
      abortControllerRef.current = null
    }
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  const getTypeIcon = (content: string) => {
    const lowerContent = content.toLowerCase()
    if (lowerContent.includes("schedule") || lowerContent.includes("time")) {
      return <Clock className="h-4 w-4 text-blue-500" />
    }
    if (lowerContent.includes("priority") || lowerContent.includes("assignment")) {
      return <BookOpen className="h-4 w-4 text-green-500" />
    }
    if (lowerContent.includes("stress") || lowerContent.includes("overwhelm")) {
      return <AlertCircle className="h-4 w-4 text-orange-500" />
    }
    if (lowerContent.includes("analysis") || lowerContent.includes("workload")) {
      return <CheckCircle className="h-4 w-4 text-purple-500" />
    }
    return null
  }

  const getTypeBadge = (content: string) => {
    const lowerContent = content.toLowerCase()
    if (lowerContent.includes("schedule")) return "Schedule"
    if (lowerContent.includes("priority")) return "Priorities"
    if (lowerContent.includes("stress")) return "Wellness"
    if (lowerContent.includes("analysis")) return "Analysis"
    if (lowerContent.includes("study") && lowerContent.includes("technique")) return "Study Tips"
    return null
  }

  const renderMessage = (message: Message) => {
    const badgeText = message.role === "assistant" ? getTypeBadge(message.content) : null
    const icon = message.role === "assistant" ? getTypeIcon(message.content) : null

    return (
      <div key={message.id} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
        {message.role === "assistant" && (
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarFallback className="bg-primary text-primary-foreground">
              <Bot className="h-4 w-4" />
            </AvatarFallback>
          </Avatar>
        )}
        <div className={`max-w-[85%] ${message.role === "user" ? "text-right" : ""}`}>
          {message.role === "assistant" && badgeText && (
            <Badge variant="secondary" className="mb-2 text-xs">
              {icon}
              <span className="ml-1">{badgeText}</span>
            </Badge>
          )}
          <div
            className={`rounded-lg px-4 py-3 text-sm whitespace-pre-wrap ${
              message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
            }`}
          >
            {message.content}
          </div>
        </div>
        {message.role === "user" && (
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarFallback className="bg-secondary">
              <User className="h-4 w-4" />
            </AvatarFallback>
          </Avatar>
        )}
      </div>
    )
  }

  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Bot className="h-5 w-5 text-primary" />
          AI Academic Assistant
          <Badge variant="outline" className="ml-auto text-xs">
            Enhanced
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 px-4">
          <div className="space-y-4 pb-4">
            {messages.map(renderMessage)}
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    <Bot className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted rounded-lg px-4 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                      <div
                        className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                        style={{ animationDelay: "0.1s" }}
                      ></div>
                      <div
                        className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                        style={{ animationDelay: "0.2s" }}
                      ></div>
                    </div>
                    <span className="text-xs text-muted-foreground">Analyzing your request...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        <form onSubmit={handleSubmit} className="p-4 border-t">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={handleInputChange}
              placeholder="Ask me to analyze your workload, create a schedule, or help with study questions..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button type="submit" disabled={isLoading || !input.trim()} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            💡 Try: "Create a study schedule for this week" • "Help me prioritize my assignments" • "Explain machine
            learning concepts"
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
