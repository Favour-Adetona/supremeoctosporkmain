import { NextResponse } from "next/server"

export async function POST(request: Request) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY

  if (!secretKey) {
    return NextResponse.json({ message: "Paystack secret key not configured" }, { status: 500 })
  }

  try {
    const body = await request.json()
    const { ownerEmail, ownerPassword, amount, storeName, staff } = body

    console.log("[v0] Paystack Initialize endpoint received body:", {
      ownerEmail,
      hasPassword: !!ownerPassword,
      storeName,
      staffCount: staff?.length,
      amount,
    })

    console.log("[Paystack Initialize] Initializing transaction for:", ownerEmail)

    // Validate required fields
    if (!ownerEmail || !ownerPassword || !storeName) {
      return NextResponse.json(
        { message: "Missing required fields: ownerEmail, ownerPassword, storeName" },
        { status: 400 },
      )
    }

    // Validate password length
    if (ownerPassword.length < 8) {
      return NextResponse.json({ message: "Admin password must be at least 8 characters" }, { status: 400 })
    }

    // Validate staff passwords if provided
    if (staff && Array.isArray(staff)) {
      for (const staffMember of staff) {
        if (!staffMember.email || !staffMember.password) {
          return NextResponse.json({ message: "All staff members must have email and password" }, { status: 400 })
        }
        if (staffMember.password.length < 8) {
          return NextResponse.json(
            { message: `Staff member ${staffMember.email}: password must be at least 8 characters` },
            { status: 400 },
          )
        }
      }
    }

    // Resolve base URL safely. Use NEXT_PUBLIC_APP_URL or NEXT_PUBLIC_VERCEL_URL
    // Accept values with or without protocol (e.g. "https://..." or "my-app.vercel.app").
    const origin = request.headers.get("origin")
    const host = request.headers.get("host")
    const publicHost = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_VERCEL_URL || ""

    let baseUrl = ""
    if (origin) {
      baseUrl = origin
    } else if (publicHost) {
      const trimmed = publicHost.replace(/\/+$/g, "")
      baseUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    } else if (host) {
      const protocol = host.includes("localhost") ? "http" : "https"
      baseUrl = `${protocol}://${host}`
    } else {
      baseUrl = "http://localhost:3000"
    }

    const callbackUrl = `${baseUrl}/api/paystack/verify`
    console.log("[Paystack Initialize] Using callback_url:", callbackUrl)
    console.log(
      "[Paystack Initialize] Paystack secret key present:",
      !!secretKey,
      "masked:",
      secretKey ? `****${secretKey.slice(-6)}` : "N/A",
    )

    const paystackPayload = {
      email: ownerEmail,
      amount: amount,
      callback_url: callbackUrl,
      metadata: {
        storeName,
        ownerEmail,
        ownerPassword,
        staff: staff || [],
        // Including as both standard fields and custom_fields for maximum compatibility
        custom_fields: [
          { display_name: "Store Name", variable_name: "storeName", value: storeName },
          { display_name: "Owner Email", variable_name: "ownerEmail", value: ownerEmail },
          { display_name: "Owner Password", variable_name: "ownerPassword", value: ownerPassword },
          { display_name: "Staff Count", variable_name: "staffCount", value: (staff?.length || 0).toString() },
        ],
      },
    }

    console.log("[v0] Paystack Request Payload:", JSON.stringify(paystackPayload, null, 2))

    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paystackPayload),
    })

    const data = await response.json()

    if (!data.status) {
      console.error("[Paystack Initialize] Initialization failed:", data.message)
      return NextResponse.json({ message: data.message }, { status: 400 })
    }

    console.log("[Paystack Initialize] Transaction initialized:", data.data.reference)
    return NextResponse.json(data.data)
  } catch (error: any) {
    console.error("[Paystack Initialize] Error:", error)
    return NextResponse.json({ message: error.message }, { status: 500 })
  }
}
