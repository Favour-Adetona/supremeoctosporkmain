import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { newPassword, confirmPassword } = body

    if (!newPassword || newPassword !== confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match" }, { status: 400 })
    }

    // Update password in Supabase Auth
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    })

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 })
    }

    // Update password_setup_required flag in users table
    const { error: tableError } = await supabase
      .from("users")
      .update({ password_setup_required: false })
      .eq("id", user.id)

    if (tableError) {
      console.error("[v0] Failed to update password_setup_required:", tableError)
      // Don't fail the request - password was updated successfully
    }

    return NextResponse.json({
      success: true,
      message: "Password updated successfully",
    })
  } catch (error: any) {
    console.error("[v0] Reset password error:", error)
    return NextResponse.json({ error: error.message || "Password reset failed" }, { status: 500 })
  }
}
