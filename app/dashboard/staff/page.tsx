import { AppShell } from "@/components/layout/app-shell"
import { StaffManagement } from "@/components/dashboard/staff-management"

export default function StaffPage() {
  return (
    <AppShell>
      <div className="p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Staff Management</h1>
          <p className="text-muted-foreground">Manage accounts and security for your store staff.</p>
        </div>
        <StaffManagement />
      </div>
    </AppShell>
  )
}
