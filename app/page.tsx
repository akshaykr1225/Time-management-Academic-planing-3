import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { DashboardOverview } from "@/components/dashboard/dashboard-overview"
import { AIChatInterface } from "@/components/ai-chat/ai-chat-interface"

export default function HomePage() {
  return (
    <DashboardLayout>
      <div className="flex h-full gap-6">
        <div className="flex-1">
          <DashboardOverview />
        </div>
        <div className="w-96">
          <AIChatInterface />
        </div>
      </div>
    </DashboardLayout>
  )
}
