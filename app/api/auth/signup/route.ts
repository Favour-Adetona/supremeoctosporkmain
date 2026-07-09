import { type NextRequest, NextResponse } from "next/server"
import { createUser, generateTempPassword, createSession } from "@/lib/local-auth"
import { setSessionCookie } from "@/lib/auth-utils"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, username, role = "admin", store_id, password_setup_required = true } = body

    // Validate input
    if (!email || !username || !store_id) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Generate temporary password
    const tempPassword = generateTempPassword()

    // Create user
    const user = createUser({
      email,
      username,
      password: tempPassword,
      role,
      store_id,
      password_setup_required,
    })

    // Create session
    const session = createSession(user.id)

    // Set cookie
    await setSessionCookie(session.token)

    // Return success with temp password for logging
    return NextResponse.json({
      success: true,
      userId: user.id,
      tempPassword, // In production, this would be sent via email
      message: "User created successfully. Temporary password has been generated.",
    })
  } catch (error: any) {
    console.error("[v0] Signup error:", error)
    return NextResponse.json({ error: error.message || "Signup failed" }, { status: 500 })
  }
}
