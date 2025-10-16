import { AIChatInterface } from "@/components/ai-chat/ai-chat-interface"

export default function AIChatPage() {
  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-balance">AI Academic Assistant</h1>
        <p className="text-muted-foreground text-pretty">
          Get personalized study advice, assignment help, and academic guidance.
        </p>
      </div>

      <AIChatInterface />
    </div>
  )
}
