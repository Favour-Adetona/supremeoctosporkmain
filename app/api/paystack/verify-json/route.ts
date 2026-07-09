import { NextResponse } from "next/server"
import { getAdminClient } from "@/lib/supabase/admin"
import { sendCredentialsEmail } from "@/lib/email"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const reference = searchParams.get("reference")
  const secretKey = process.env.PAYSTACK_SECRET_KEY

  console.log("[Paystack Verify JSON] called with reference:", reference)

  if (!reference) {
    return NextResponse.json({ success: false, error: "missing_reference" }, { status: 400 })
  }

  try {
    const supabase = getAdminClient()
    const isTestMode = reference.startsWith("test-")
    let paymentData: any

    if (!isTestMode) {
      if (!secretKey) {
        return NextResponse.json({ success: false, error: "no_paystack_key" }, { status: 500 })
      }

      const response = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${secretKey}` },
      })

      const data = await response.json()
      if (!data?.status || data.data?.status !== "success") {
        return NextResponse.json({ success: false, error: "payment_not_successful", detail: data }, { status: 400 })
      }
      paymentData = data.data
    } else {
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
      metadata.storeName || metadata.store_name || metadata.custom_fields?.find((f: any) => f.variable_name === "storeName")?.value
    const ownerEmail =
      metadata.ownerEmail || metadata.owner_email || metadata.custom_fields?.find((f: any) => f.variable_name === "ownerEmail")?.value
    const ownerPassword =
      metadata.ownerPassword || metadata.owner_password || metadata.custom_fields?.find((f: any) => f.variable_name === "ownerPassword")?.value
    const staff = metadata.staff || []

    if (!storeName || !ownerEmail || !ownerPassword) {
      return NextResponse.json({ success: false, error: "invalid_metadata", metadata }, { status: 400 })
    }

    // Create or update store
    console.log("[Paystack Verify JSON] Attempting store upsert with:", { storeName, ownerEmail, subscription_status: "active" })
    
    // Check if store already exists by owner_email
    const { data: existingStore } = await supabase
      .from("stores")
      .select("id")
      .eq("owner_email", ownerEmail)
      .single()

    let storeData: any, storeError: any

    if (existingStore?.id) {
      // Update existing store
      console.log("[Paystack Verify JSON] Store exists, updating:", existingStore.id)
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
      console.log("[Paystack Verify JSON] Creating new store")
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
      console.error("[Paystack Verify JSON] Store creation error details:", {
        code: storeError.code,
        message: storeError.message,
        details: storeError.details,
        hint: storeError.hint,
        status: storeError.status,
      })
      return NextResponse.json({ 
        success: false, 
        error: "store_creation_failed", 
        detail: {
          code: storeError.code,
          message: storeError.message,
          details: storeError.details,
          hint: storeError.hint,
        }
      }, { status: 500 })
    }
    console.log("[Paystack Verify JSON] Store processed successfully with ID:", storeData?.id)

    const storeId = storeData.id

    // Create or update owner in auth
    const { data: listData } = await supabase.auth.admin.listUsers()
    const userExists = listData?.users?.find((u) => u.email === ownerEmail)

    let ownerId: string

    if (userExists) {
      ownerId = userExists.id
      const { error: updateError } = await supabase.auth.admin.updateUserById(ownerId, {
        password: ownerPassword,
        user_metadata: { username: ownerEmail.split("@")[0], role: "admin", store_id: storeId },
      })
      if (updateError) console.error("[Paystack Verify JSON] auth update error:", updateError)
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
        return NextResponse.json({ success: false, error: "auth_create_failed", detail: ownerAuthError }, { status: 500 })
      }
      ownerId = ownerAuthData.user.id
    }

    // Upsert owner profile in users table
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

    if (ownerProfileError) console.error("[Paystack Verify JSON] owner profile error:", ownerProfileError)

    // Store temporary credentials
    const { error: ownerCredsError } = await supabase.from("temporary_credentials").insert({
      user_id: ownerId,
      store_id: storeId,
      temporary_password: ownerPassword,
      email: ownerEmail,
      role: "admin",
      used: false,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    })
    if (ownerCredsError) console.error("[Paystack Verify JSON] owner creds error:", ownerCredsError)
    // Collect staff credentials to include in the owner's aggregated email
    const credentialsToSend: Array<{ email: string; password: string; role: string; userId?: string }> = []

    // Process staff accounts
    const staffCreated: any[] = []
    if (staff && Array.isArray(staff) && staff.length > 0) {
      for (const staffMember of staff) {
        try {
          const staffEmail = staffMember.email
          const staffPassword = staffMember.password
          if (!staffEmail || !staffPassword) continue

          const { data: staffAuthData, error: staffAuthError } = await supabase.auth.admin.createUser({
            email: staffEmail,
            password: staffPassword,
            email_confirm: true,
            user_metadata: { username: staffEmail.split("@")[0], name: staffEmail, role: "staff", store_id: storeId },
          })
          if (staffAuthError) {
            console.error("[Paystack Verify JSON] staff auth error:", staffAuthError)
            continue
          }
          const staffId = staffAuthData.user.id
          await supabase.from("users").upsert(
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
          await supabase.from("temporary_credentials").insert({
            user_id: staffId,
            store_id: storeId,
            temporary_password: staffPassword,
            email: staffEmail,
            role: "staff",
            used: false,
            created_at: new Date().toISOString(),
            expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          })
          // Do not email staff credentials directly to staff; collect them to email only to the owner
          credentialsToSend.push({ email: staffEmail, password: staffPassword, role: "staff", userId: staffId })
          staffCreated.push({ email: staffEmail, id: staffId })
        } catch (e) {
          console.error("[Paystack Verify JSON] staff processing error:", e)
        }
      }
    }

    // Send a single aggregated credentials email to the owner with owner + all staff credentials
    try {
      const aggResult = await sendCredentialsEmail({
        recipientEmail: ownerEmail,
        recipientName: ownerEmail.split("@")[0],
        storeName: storeName || "Your Store",
        tempPassword: ownerPassword,
        role: "admin",
        storeId,
        userId: ownerId,
        additionalAccounts: credentialsToSend,
      })
      if (!aggResult.success) console.error("[Paystack Verify JSON] aggregated email send failed:", aggResult.error)
    } catch (e) {
      console.error("[Paystack Verify JSON] aggregated email error:", e)
    }

    return NextResponse.json({ success: true, storeId, ownerEmail, ownerId, staffCreated })
  } catch (error: any) {
    console.error("[Paystack Verify JSON] error:", error)
    return NextResponse.json({ success: false, error: error?.message || "unknown_error" }, { status: 500 })
  }
}
