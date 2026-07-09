import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Sign out from Supabase
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error("[Logout] Supabase signout error:", error)
      // Continue with logout even if Supabase signout fails
    }

    console.log("[Logout] User signed out successfully")

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Logout] Error:", error)
    return NextResponse.json({ error: error.message || "Logout failed" }, { status: 500 })
  }
}
