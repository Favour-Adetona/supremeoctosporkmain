import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    let body
    try {
      body = await request.json()
    } catch (parseError) {
      console.error("[Login] JSON parse error:", parseError)
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
    }

    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 })
    }

    const supabase = await createClient()

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError) {
      console.error("[Login] Auth error:", authError)
      return NextResponse.json({ error: authError.message || "Invalid email or password" }, { status: 401 })
    }

    if (!authData.user) {
      console.error("[Login] No user returned from auth")
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    // Get user profile from our users table
    const { data: userProfile, error: profileError } = await supabase
      .from("users")
      .select("*")
      .eq("id", authData.user.id)
      .single()

    if (profileError) {
      console.error("[Login] User profile fetch error:", profileError)
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    if (!userProfile) {
      console.error("[Login] No user profile found for user:", authData.user.id)
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    console.log("[v0] Login successful for user:", {
      id: authData.user.id,
      email: authData.user.email,
      store_id: userProfile.store_id,
      password_setup_required: userProfile.password_setup_required,
    })

    return NextResponse.json({
      success: true,
      user: {
        id: userProfile.id,
        email: authData.user.email,
        username: userProfile.username,
        name: userProfile.name,
        role: userProfile.role,
        store_id: userProfile.store_id,
        password_setup_required: userProfile.password_setup_required,
      },
    })
  } catch (error: any) {
    console.error("[Login] Unexpected error:", {
      message: error?.message,
      stack: error?.stack,
      error: error,
    })
    return NextResponse.json(
      { error: error?.message || "Login failed" },
      { status: 500 }
    )
  }
}
