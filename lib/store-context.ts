// Helper functions to get current user's store_id
import { createClient } from "@/lib/supabase/client"
import { createClient as createServerClient } from "@/lib/supabase/server"

export async function getCurrentUserStoreId(): Promise<string> {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error("No authenticated user")

  const { data: userProfile } = await supabase.from("users").select("store_id").eq("id", user.id).single()

  if (!userProfile?.store_id) throw new Error("User not associated with a store")

  return userProfile.store_id
}

export async function getCurrentUserStoreIdServer(): Promise<string | null> {
  const supabase = await createServerClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) return null

  const { data: userProfile } = await supabase.from("users").select("store_id").eq("id", user.id).single()

  return userProfile?.store_id || null
}
