import { NextResponse } from "next/server"

/**
 * TEST ENDPOINT ONLY
 * Simulates a Paystack callback for local testing
 * 
 * Usage: Visit http://localhost:3000/api/paystack/test-callback?reference=test-1234567890
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const testReference = searchParams.get("reference") || "test-" + Date.now()

  console.log("\n")
  console.log("============================================")
  console.log("TEST CALLBACK INITIATED")
  console.log("============================================")
  console.log("Test Reference:", testReference)
  console.log("Current Time:", new Date().toISOString())
  console.log("============================================\n")

  // Redirect to the actual verify endpoint with the test reference
  const verifyUrl = new URL("/api/paystack/verify", request.url)
  verifyUrl.searchParams.set("reference", testReference)

  console.log("Redirecting to verify endpoint:", verifyUrl.toString())

  return NextResponse.redirect(verifyUrl)
}
