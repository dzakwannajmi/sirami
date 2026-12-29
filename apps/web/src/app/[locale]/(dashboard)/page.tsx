import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { DeviceAnalyticsCard } from "@/components/device-analytics-card"
import { PumpActivityLog } from "@/components/pump-activity-log"
import { PumpSettingsCard } from "@/components/pump-settings-card"
import { SectionCards } from "@/components/section-cards"
import { SensorHistoryTable } from "@/components/sensor-history-table"
import { WiringCard } from "@/components/wiring-card"

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <SectionCards />
      <div className="grid grid-cols-1 gap-4 px-4 @3xl/main:grid-cols-2 lg:px-6">
        <PumpSettingsCard />
        <PumpActivityLog />
        <DeviceAnalyticsCard />
      </div>
      <div className="px-4 lg:px-6">
        <ChartAreaInteractive />
      </div>
      <div className="px-4 lg:px-6">
        <SensorHistoryTable />
      </div>
      <div className="px-4 lg:px-6">
        <WiringCard />
      </div>
    </div>
  )
}
