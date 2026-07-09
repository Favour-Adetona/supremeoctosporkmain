import { createClient } from "@supabase/supabase-js"

let adminClient: any = null

/**
 * Get a Supabase admin client using the service role key.
 * This client has admin privileges and can create users, modify data, etc.
 * IMPORTANT: Only use this on the server side. Never expose the service role key to the client.
 */
export function getAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("[v0] Missing Supabase admin credentials:", {
      hasUrl: !!supabaseUrl,
      hasKey: !!serviceRoleKey,
    })
    throw new Error("Supabase admin credentials not configured")
  }

    console.log("[Admin Client] Initializing with URL:", supabaseUrl)
    console.log("[Admin Client] Service role key present:", !!serviceRoleKey)
    console.log("[Admin Client] Service role key length:", serviceRoleKey?.length)
    console.log("[Admin Client] Service role key (masked):", serviceRoleKey ? `${serviceRoleKey.substring(0, 20)}...${serviceRoleKey.substring(serviceRoleKey.length - 20)}` : "N/A")

  if (!adminClient) {
    adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  }

  return adminClient
}
