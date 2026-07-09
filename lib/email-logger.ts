import { createClient } from "@/lib/supabase/server"

interface LogEmailProps {
  storeId: string
  userEmail: string
  userId?: string
  recipientName: string
  recipientRole: "admin" | "staff"
  emailType?: "credentials" | "password_reset" | "welcome"
  subject: string
  resendMessageId?: string
  status?: "pending" | "sent" | "failed" | "bounced"
  failureReason?: string
}

export async function logEmailNotification({
  storeId,
  userEmail,
  userId,
  recipientName,
  recipientRole,
  emailType = "credentials",
  subject,
  resendMessageId,
  status = "sent",
  failureReason,
}: LogEmailProps) {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase.from("email_notifications").insert({
      store_id: storeId,
      user_email: userEmail,
      user_id: userId || null,
      recipient_name: recipientName,
      recipient_role: recipientRole,
      email_type: emailType,
      subject: subject,
      resend_message_id: resendMessageId || null,
      status: status,
      failure_reason: failureReason || null,
    })

    if (error) {
      console.error("[v0] Failed to log email notification:", error)
      return { success: false, error: error.message }
    }

    console.log("[v0] Email notification logged successfully")
    return { success: true, data }
  } catch (error) {
    console.error("[v0] Error logging email notification:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function getEmailNotificationHistory(storeId: string) {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("email_notifications")
      .select("*")
      .eq("store_id", storeId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("[v0] Failed to fetch email notifications:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("[v0] Error fetching email notifications:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}
