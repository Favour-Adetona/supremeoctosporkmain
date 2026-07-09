import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const supabase = createClient()

    // Use Supabase's built-in password reset
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password`,
    })

    if (error) {
      console.error("[Forgot Password] Error:", error)
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    console.log("[Forgot Password] Reset email sent to:", email)
    return NextResponse.json({ success: true, message: "Password reset email sent" })
  } catch (error: any) {
    console.error("[Forgot Password] Error:", error)
    return NextResponse.json({ error: error.message || "Failed to send reset email" }, { status: 500 })
  }
}
