"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, RefreshCw, UserCheck } from "lucide-react"

export function StaffManagement() {
  const [staff, setStaff] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()
  const { toast } = useToast()

  async function fetchStaff() {
    setIsLoading(true)
    const {
      data: { user },
    } = await supabase.auth.getUser()
    const { data: profile } = await supabase.from("users").select("store_id").eq("id", user?.id).single()

    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("store_id", profile?.store_id)
      .order("created_at", { ascending: false })

    if (!error) setStaff(data)
    setIsLoading(false)
  }

  useEffect(() => {
    fetchStaff()
  }, [])

  const handleResetPassword = async (userId: string, email: string) => {
    const tempPassword = Math.random().toString(36).slice(-10)
    try {
      // In a real app, this would be a server action calling supabase.auth.admin.updateUser
      toast({ title: "Success", description: `Temporary password generated for ${email}: ${tempPassword}` })
      await supabase
        .from("users")
        .update({ password_status: "temporary", temp_password: tempPassword })
        .eq("id", userId)
      fetchStaff()
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: "Failed to reset password" })
    }
  }

  if (isLoading)
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    )

  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email/Username</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {staff.map((member) => (
            <TableRow key={member.id}>
              <TableCell className="font-medium">{member.name}</TableCell>
              <TableCell>{member.username}</TableCell>
              <TableCell className="capitalize">{member.role}</TableCell>
              <TableCell>
                <Badge variant={member.password_status === "permanent" ? "default" : "secondary"}>
                  {member.password_status === "permanent" ? (
                    <UserCheck className="h-3 w-3 mr-1" />
                  ) : (
                    <RefreshCw className="h-3 w-3 mr-1" />
                  )}
                  {member.password_status === "permanent" ? "Active" : "Pending Setup"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm" onClick={() => handleResetPassword(member.id, member.username)}>
                  Reset Password
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
