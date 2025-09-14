import { DashboardLayout } from "@/components/dashboard-layout"
import { DataPermissions } from "@/components/data-permissions"

export default function PermissionsPage() {
  return (
    <DashboardLayout>
      <DataPermissions />
    </DashboardLayout>
  )
}
