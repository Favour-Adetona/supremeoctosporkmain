"use client"

import { useState } from "react"
import { SiteHeader } from "@/components/site-header"
import { Footer } from "@/components/footer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, Copy, Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"

export default function SubscriptionSuccessPage({
  searchParams,
}: {
  searchParams: { store?: string; owner?: string; tempPassword?: string; staffCount?: string }
}) {
  const [showPassword, setShowPassword] = useState(false)
  const { toast } = useToast()

  const handleCopyPassword = (password: string) => {
    navigator.clipboard.writeText(password)
    toast({
      title: "Copied!",
      description: "Temporary password copied to clipboard",
    })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 container py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-4">
            <div className="mb-6 flex justify-center">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Subscription Successful!</h1>
            <p className="text-muted-foreground mb-8 text-balance">
              Your store has been created and admin and staff accounts have been set up.
            </p>
          </div>

          <Card className="mb-4 border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                Setup Instructions
              </CardTitle>
            </CardHeader>
            <CardContent className="text-left space-y-4 text-sm">
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold">
                  1
                </div>
                <p>Admin and Staff should proceed to login with their credentials</p>
              </div>
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold">
                  2
                </div>
                <p>You can reset password on the login page</p>
              </div>
            </CardContent>
          </Card>

          <Button asChild className="w-full h-12 rounded-xl text-lg mt-4">
            <Link href="/login">Go to Dashboard Login</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  )
}
