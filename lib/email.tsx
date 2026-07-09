import { Resend } from "resend"
import { logEmailNotification } from "@/lib/email-logger"

const resend = new Resend(process.env.RESEND_API_KEY)

interface SendCredentialsEmailProps {
  recipientEmail: string
  recipientName: string
  storeName: string
  tempPassword: string
  role: "admin" | "staff"
  storeId?: string
  userId?: string
  additionalAccounts?: Array<{ email: string; password: string; role: "admin" | "staff"; userId?: string }>
}

export async function sendCredentialsEmail({
  recipientEmail,
  recipientName,
  storeName,
  tempPassword,
  role,
  storeId,
  userId,
  additionalAccounts,
}: SendCredentialsEmailProps) {
  try {
    console.log("[v0] sendCredentialsEmail called for:", { recipientEmail, role, additionalAccounts })
    const subject = `Your ${storeName} ${role === "admin" ? "Admin" : "Staff"} Account Credentials`

    const additionalSection = additionalAccounts
      ? additionalAccounts.map(
          (a) => `
              <div class="credentials">
                <div>
                  <div class="label">${a.role === 'admin' ? 'Admin' : 'Staff'} Email:</div>
                  <div class="value">${a.email}</div>
                </div>
                <div style="margin-top:8px;">
                  <div class="label">Password:</div>
                  <div class="value">${a.password}</div>
                </div>
              </div>
            `,
        ).join('')
      : ''

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #06b6d4 0%, #ea580c 100%); color: white; padding: 20px; border-radius: 8px; }
            .content { padding: 20px; background: #f9fafb; border-radius: 8px; margin: 20px 0; }
            .credentials { background: white; padding: 15px; border: 1px solid #e5e7eb; border-radius: 6px; margin: 10px 0; }
            .label { font-weight: bold; color: #374151; font-size: 14px; }
            .value { font-family: monospace; background: #f3f4f6; padding: 8px 12px; border-radius: 4px; word-break: break-all; }
            .important { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 4px; margin: 15px 0; }
            .button { display: inline-block; background: linear-gradient(135deg, #06b6d4 0%, #ea580c 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin-top: 15px; }
            .footer { text-align: center; font-size: 12px; color: #999; margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to ${storeName}!</h1>
              <p>Your ${role === "admin" ? "admin" : "staff"} account has been created.</p>
            </div>

            <div class="content">
              <p>Hello ${recipientName},</p>
              <p>Your ${storeName} store management account has been successfully created. Below are your login credentials:</p>

              <div class="credentials">
                <div>
                  <div class="label">Email:</div>
                  <div class="value">${recipientEmail}</div>
                </div>
              </div>

              <div class="credentials">
                <div>
                  <div class="label">Password:</div>
                  <div class="value">${tempPassword}</div>
                </div>
              </div>

              ${additionalSection}

              <div class="important">
                <strong>Important:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                  <li>Keep your password secure and do not share it with anyone.</li>
                  <li>If you did not create this account, please contact support immediately.</li>
                  <li>You can change your password anytime in your account settings.</li>
                </ul>
              </div>

              <a href="${process.env.NEXT_PUBLIC_APP_URL || "https://yourapp.com"}/login" class="button">Go to Login Page</a>

              <div style="margin-top: 30px; padding: 15px; background: #eff6ff; border-radius: 6px;">
                <h3 style="margin-top: 0;">Next Steps:</h3>
                <ol style="margin: 10px 0;">
                  <li>Click the login button above or visit your login page</li>
                  <li>Enter your email and password</li>
                  <li>Start managing your store!</li>
                </ol>
              </div>
            </div>

            <div class="footer">
              <p>If you have any questions, please contact our support team.</p>
              <p>&copy; ${new Date().getFullYear()} Store Management System. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `

    const result = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "noreply@storems.com",
      to: recipientEmail,
      subject: subject,
      html: htmlContent,
    })

    console.log("[v0] Email sent successfully:", result)

    if (storeId) {
      await logEmailNotification({
        storeId,
        userEmail: recipientEmail,
        userId,
        recipientName,
        recipientRole: role,
        emailType: "credentials",
        subject,
        resendMessageId: result.id,
        status: "sent",
      })
    }

    return { success: true, messageId: result.id }
  } catch (error) {
    console.error("[v0] Failed to send email:", error)

    if (storeId) {
      await logEmailNotification({
        storeId,
        userEmail: recipientEmail,
        userId,
        recipientName,
        recipientRole: role,
        emailType: "credentials",
        subject: `Your ${storeName} ${role === "admin" ? "Admin" : "Staff"} Account Credentials`,
        status: "failed",
        failureReason: error instanceof Error ? error.message : "Unknown error",
      })
    }

    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function sendBulkCredentialsEmails(
  emails: Array<{
    recipientEmail: string
    recipientName: string
    storeName: string
    tempPassword: string
    role: "admin" | "staff"
    storeId?: string
    userId?: string
  }>,
) {
  const results = await Promise.all(emails.map((email) => sendCredentialsEmail(email)))
  return results
}
