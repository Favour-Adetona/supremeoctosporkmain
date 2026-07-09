"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Card, CardContent } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, Plus, Trash2 } from "lucide-react"

const formSchema = z.object({
  storeName: z.string().min(2, "Store name must be at least 2 characters"),
  ownerEmail: z.string().email("Invalid email address"),
  ownerPassword: z.string().min(8, "Password must be at least 8 characters"),
  staffEmails: z.array(z.string().email("Invalid staff email")).optional(),
})

export function SubscriptionForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [staffEmailInputs, setStaffEmailInputs] = useState<string[]>([])
  const [staffPasswordInputs, setStaffPasswordInputs] = useState<string[]>([])
  const { toast } = useToast()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      storeName: "",
      ownerEmail: "",
      ownerPassword: "",
      staffEmails: [],
    },
  })

  const addStaffEmail = () => {
    setStaffEmailInputs([...staffEmailInputs, ""])
    setStaffPasswordInputs([...staffPasswordInputs, ""])
  }

  const removeStaffEmail = (index: number) => {
    const newEmails = [...staffEmailInputs]
    newEmails.splice(index, 1)
    setStaffEmailInputs(newEmails)

    const newPasswords = [...staffPasswordInputs]
    newPasswords.splice(index, 1)
    setStaffPasswordInputs(newPasswords)
  }

  const updateStaffEmail = (index: number, value: string) => {
    const newEmails = [...staffEmailInputs]
    newEmails[index] = value
    setStaffEmailInputs(newEmails)
  }

  const updateStaffPassword = (index: number, value: string) => {
    const newPasswords = [...staffPasswordInputs]
    newPasswords[index] = value
    setStaffPasswordInputs(newPasswords)
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true)

    console.log("[v0] Subscription Form - Submit started", {
      storeName: values.storeName,
      ownerEmail: values.ownerEmail,
      staffCount: staffEmailInputs.length,
    })

    // Validate and build staff data
    const staffData = staffEmailInputs
      .map((email, index) => ({
        email: email.trim(),
        password: staffPasswordInputs[index]?.trim() || "",
      }))
      .filter((staff) => staff.email !== "")

    // Validate all staff have passwords
    if (staffData.some((staff) => staff.password.length < 8)) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "All staff members must have passwords with at least 8 characters",
      })
      setIsLoading(false)
      return
    }

    try {
      // Explicit data structure for the API call
      const payload = {
        storeName: values.storeName,
        ownerEmail: values.ownerEmail,
        ownerPassword: values.ownerPassword,
        staff: staffData,
        amount: 1000000, // ₦10,000 in kobo
      }

      console.log("[v0] Paystack Initialize payload:", payload)

      const response = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        console.error("[v0] Paystack Initialize error:", data)
        throw new Error(data.message || "Failed to initialize payment")
      }

      console.log("[v0] Redirecting to Paystack checkout URL:", data.authorization_url)
      // Redirect to Paystack checkout
      window.location.href = data.authorization_url
    } catch (error: any) {
      console.error("[Subscription Form] Submission error:", {
        message: error.message,
        error,
      })
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "An unexpected error occurred",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="border-none shadow-none">
      <CardContent className="p-0">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="storeName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Store Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your store name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ownerEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Owner Email</FormLabel>
                  <FormControl>
                    <Input placeholder="owner@example.com" {...field} />
                  </FormControl>
                  <FormDescription>This will be the main administrator account.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ownerPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Admin Password</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter password (min 8 characters)" type="password" {...field} />
                  </FormControl>
                  <FormDescription>You'll use this to login to your admin account.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <FormLabel>Staff Members (Optional)</FormLabel>
                <Button type="button" variant="outline" size="sm" onClick={addStaffEmail}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Staff
                </Button>
              </div>
              {staffEmailInputs.map((email, index) => (
                <div key={index} className="space-y-2 p-4 border rounded-lg bg-muted/30">
                  <div className="text-sm font-medium">Staff Member {index + 1}</div>
                  <Input
                    placeholder="staff@example.com"
                    type="email"
                    value={email}
                    onChange={(e) => updateStaffEmail(index, e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Input
                      placeholder="Password (min 8 characters)"
                      type="password"
                      value={staffPasswordInputs[index] || ""}
                      onChange={(e) => updateStaffPassword(index, e.target.value)}
                      className="flex-1"
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeStaffEmail(index)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                "Subscribe & Pay ₦10,000"
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
