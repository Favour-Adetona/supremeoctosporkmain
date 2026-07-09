import { NextResponse } from "next/server"
import { getAdminClient } from "@/lib/supabase/admin"
import { sendCredentialsEmail } from "@/lib/email"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const reference = searchParams.get("reference")
  const secretKey = process.env.PAYSTACK_SECRET_KEY

  console.log("[Paystack Verify] ========== ENDPOINT CALLED ==========")
  console.log("[Paystack Verify] Reference:", reference)
  console.log("[Paystack Verify] URL:", request.url)
  console.log(
    "[Paystack Verify] Secret key present:",
    !!secretKey,
    "masked:",
    secretKey ? `****${secretKey.slice(-6)}` : "N/A",
  )
  console.log("[Paystack Verify] ======================================")

  if (!reference) {
    console.error("[Paystack Verify] Missing reference parameter")
    return NextResponse.redirect(new URL("/subscribe?error=missing_params", request.url))
  }

  try {
    const supabase = getAdminClient()
    const isTestMode = reference.startsWith("test-")
    let paymentData: any

    if (!isTestMode) {
      if (!secretKey) {
        console.error("[v0] Paystack secret key not configured")
        return NextResponse.redirect(new URL("/subscribe?error=no_paystack_key", request.url))
      }

      console.log("[v0] Verifying payment reference:", reference)
      const response = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
      })

      const data = await response.json()

      console.log("[v0] Paystack Verification Result:", JSON.stringify(data, null, 2))

      if (!data?.status || data.data?.status !== "success") {
        console.error("[v0] Payment verification failed:", data)
        return NextResponse.redirect(new URL("/subscribe?error=payment_failed", request.url))
      }

      paymentData = data.data
    } else {
      console.log("[Paystack Verify] Using test mode payment data")
      paymentData = {
        status: "success",
        metadata: {
          storeName: "Test Store",
          ownerEmail: "test@example.com",
          ownerPassword: "Test@1234567",
          staff: [],
        },
      }
    }

    const metadata = paymentData.metadata || {}
    const storeName =
      metadata.storeName ||
      metadata.store_name ||
      metadata.custom_fields?.find((f: any) => f.variable_name === "storeName")?.value
    const ownerEmail =
      metadata.ownerEmail ||
      metadata.owner_email ||
      metadata.custom_fields?.find((f: any) => f.variable_name === "ownerEmail")?.value
    const ownerPassword =
      metadata.ownerPassword ||
      metadata.owner_password ||
      metadata.custom_fields?.find((f: any) => f.variable_name === "ownerPassword")?.value
    const staff = metadata.staff || []

    console.log("[v0] Extracted Metadata for User Creation:", {
      storeName,
      ownerEmail,
      hasPassword: !!ownerPassword,
      staffCount: staff?.length,
    })

    if (!storeName || !ownerEmail || !ownerPassword) {
      console.error("[v0] Missing metadata in verification response:", metadata)
      return NextResponse.redirect(new URL("/subscribe?error=invalid_metadata", request.url))
    }

    console.log("[v0] Proceeding with store and user creation...")

    // Create or update store
    console.log("[Paystack Verify] Attempting store creation for:", ownerEmail)
    
    // Check if store already exists by owner_email
    const { data: existingStore } = await supabase
      .from("stores")
      .select("id")
      .eq("owner_email", ownerEmail)
      .single()

    let storeData: any, storeError: any

    if (existingStore?.id) {
      // Update existing store
      console.log("[Paystack Verify] Store exists, updating:", existingStore.id)
      const result = await supabase
        .from("stores")
        .update({
          name: storeName,
          subscription_status: "active",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingStore.id)
        .select()
        .single()
      storeData = result.data
      storeError = result.error
    } else {
      // Create new store
      console.log("[Paystack Verify] Creating new store")
      const result = await supabase
        .from("stores")
        .insert({
          name: storeName,
          owner_email: ownerEmail,
          subscription_status: "active",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()
      storeData = result.data
      storeError = result.error
    }

    if (storeError) {
      console.error("[Paystack Verify] Store creation error:", {
        code: storeError.code,
        message: storeError.message,
        details: storeError.details,
        hint: storeError.hint,
      })
      return NextResponse.redirect(new URL(`/subscribe?error=${encodeURIComponent(storeError.message)}`, request.url))
    }

    if (!storeData || !storeData.id) {
      console.error("[Paystack Verify] Store created but no ID returned:", storeData)
      return NextResponse.redirect(new URL("/subscribe?error=store_creation_failed", request.url))
    }

    const storeId = storeData.id
    console.log("[Paystack Verify] Store processed successfully with ID:", storeId)

    // Create owner account in Supabase Auth using the provided password
    console.log("[v0] Creating/Checking admin auth user:", ownerEmail)

    const { data: listData } = await supabase.auth.admin.listUsers()
    const userExists = listData?.users?.find((u) => u.email === ownerEmail)

    let ownerId: string

    if (userExists) {
      console.log("[Paystack Verify] User already exists in Auth, updating metadata...")
      ownerId = userExists.id
      const { error: updateError } = await supabase.auth.admin.updateUserById(ownerId, {
        password: ownerPassword, // ensure password is updated to what the user expects
        user_metadata: {
          username: ownerEmail.split("@")[0],
          role: "admin",
          store_id: storeId,
        },
      })
      if (updateError) console.error("[Paystack Verify] Auth update error:", updateError)
    } else {
      const { data: ownerAuthData, error: ownerAuthError } = await supabase.auth.admin.createUser({
        email: ownerEmail,
        password: ownerPassword,
        email_confirm: true,
        user_metadata: {
          username: ownerEmail.split("@")[0],
          name: ownerEmail,
          role: "admin",
          store_id: storeId,
          password_setup_required: false,
        },
      })

      if (ownerAuthError) {
        console.error("[v0] Admin auth creation failed:", ownerAuthError)
        return NextResponse.redirect(
          new URL(`/subscribe?error=${encodeURIComponent(ownerAuthError.message)}`, request.url),
        )
      }
      ownerId = ownerAuthData.user.id
    }

    console.log("[Paystack Verify] Owner auth account created/updated with ID:", ownerId)

    // Create owner profile
    console.log("[Paystack Verify] Syncing owner profile in users table...")
    const { error: ownerProfileError } = await supabase.from("users").upsert(
      {
        id: ownerId,
        email: ownerEmail,
        username: ownerEmail.split("@")[0],
        name: ownerEmail,
        role: "admin",
        store_id: storeId,
        password_setup_required: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    )

    if (ownerProfileError) {
      console.error("[Paystack Verify] Owner profile creation error:", {
        code: ownerProfileError.code,
        message: ownerProfileError.message,
        userId: ownerId,
      })
      // Continue even if profile creation fails, but log it
    } else {
      console.log("[Paystack Verify] Owner profile created successfully")
    }

    // Store credentials
    console.log("[Paystack Verify] Storing owner credentials...")
    const { error: ownerCredsError } = await supabase.from("temporary_credentials").insert({
      user_id: ownerId,
      store_id: storeId,
      temporary_password: ownerPassword,
      email: ownerEmail,
      role: "admin",
      used: false,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    })

    if (ownerCredsError) {
      console.error("[Paystack Verify] Owner credentials storage error:", {
        code: ownerCredsError.code,
        message: ownerCredsError.message,
      })
    } else {
      console.log("[Paystack Verify] Owner credentials stored successfully")
    }

    // Collect credentials to send to owner (owner included)
    const credentialsToSend: Array<{ email: string; password?: string; role: string; userId?: string }> = [
      { email: ownerEmail, password: ownerPassword, role: "admin", userId: ownerId },
    ]

    // Create staff accounts
    const staffCredsData: any[] = []

    if (staff && Array.isArray(staff) && staff.length > 0) {
      console.log("[Paystack Verify] Creating", staff.length, "staff accounts...")
      for (let i = 0; i < staff.length; i++) {
        const staffMember = staff[i]
        const staffEmail = staffMember.email
        const staffPassword = staffMember.password

        if (!staffEmail || !staffPassword) {
          console.warn("[Paystack Verify] Skipping staff member", i + 1, "- missing email or password")
          continue
        }

        console.log("[Paystack Verify] Creating staff account", i + 1, "for:", staffEmail)

        const { data: staffAuthData, error: staffAuthError } = await supabase.auth.admin.createUser({
          email: staffEmail,
          password: staffPassword,
          email_confirm: true,
          user_metadata: {
            username: staffEmail.split("@")[0],
            name: staffEmail,
            role: "staff",
            store_id: storeId,
            password_setup_required: false,
          },
        })

        if (staffAuthError) {
          console.error("[Paystack Verify] Staff auth creation error for", staffEmail, ":", {
            code: staffAuthError.code,
            message: staffAuthError.message,
          })
          continue
        }

        if (!staffAuthData?.user?.id) {
          console.warn("[Paystack Verify] Staff auth created but no ID returned for:", staffEmail)
          continue
        }

        const staffId = staffAuthData.user.id
        console.log("[Paystack Verify] Staff auth account created with ID:", staffId)

        // Create staff profile
        console.log("[Paystack Verify] Syncing staff profile in users table...")
        const { error: staffProfileError } = await supabase.from("users").upsert(
          {
            id: staffId,
            email: staffEmail,
            username: staffEmail.split("@")[0],
            name: staffEmail,
            role: "staff",
            store_id: storeId,
            password_setup_required: false,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        )

        if (staffProfileError) {
          console.error("[Paystack Verify] Staff profile creation error for", staffEmail, ":", {
            code: staffProfileError.code,
            message: staffProfileError.message,
          })
        } else {
          console.log("[Paystack Verify] Staff profile created for:", staffEmail)
        }

        // Store staff credentials
        const { error: staffCredsError } = await supabase.from("temporary_credentials").insert({
          user_id: staffId,
          store_id: storeId,
          temporary_password: staffPassword,
          email: staffEmail,
          role: "staff",
          used: false,
          created_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
        })

        if (staffCredsError) {
          console.error("[Paystack Verify] Staff credentials storage error for", staffEmail, ":", {
            code: staffCredsError.code,
            message: staffCredsError.message,
          })
          continue
        }

        console.log("[Paystack Verify] Staff credentials stored for:", staffEmail)
        staffCredsData.push({
          email: staffEmail,
          role: "staff",
        })

        // Do not send staff passwords directly to staff. Add staff creds to the aggregated list for the owner.
        credentialsToSend.push({ email: staffEmail, password: staffPassword, role: "staff", userId: staffId })
      }
    }

    console.log("[Paystack Verify] Account creation completed. Staff created:", staffCredsData.length)

    // Send aggregated credentials email to owner containing owner + all staff credentials
    try {
      const staffAdditional = credentialsToSend.filter((c) => c.role === "staff")
      const aggResult = await sendCredentialsEmail({
        recipientEmail: ownerEmail,
        recipientName: ownerEmail.split("@")[0],
        storeName: storeName || "Your Store",
        tempPassword: ownerPassword,
        role: "admin",
        storeId: storeId,
        userId: ownerId,
        additionalAccounts: staffAdditional as any,
      })
      if (!aggResult.success) console.error("[Paystack Verify] Aggregated owner email failed:", aggResult.error)
      else console.log("[Paystack Verify] Aggregated owner email sent")
    } catch (e) {
      console.error("[Paystack Verify] Aggregated owner email error:", e)
    }

    const successUrl = new URL("/subscribe/success", request.url)
    successUrl.searchParams.set("store", storeId)
    successUrl.searchParams.set("owner", ownerEmail)
    successUrl.searchParams.set("staffCount", staffCredsData.length.toString())
    return NextResponse.redirect(successUrl)
  } catch (error: any) {
    console.error("[Paystack Verify] Verification error:", {
      message: error?.message,
      stack: error?.stack,
      error,
    })
    return NextResponse.redirect(
      new URL(`/subscribe?error=${encodeURIComponent(error?.message || "unknown")}`, request.url),
    )
  }
}
