import Link from "next/link"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

export function PricingSection() {
  return (
    <section id="pricing" className="py-24">
      <div className="container">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-4">Simple, Transparent Pricing</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            One plan. All features. Grow your business without limits.
          </p>
        </div>
        <div className="max-w-lg mx-auto">
          <Card className="border-primary shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-primary text-primary-foreground px-4 py-1 text-sm font-bold rounded-bl-lg">
              POPULAR
            </div>
            <CardHeader className="text-center pb-8 pt-10">
              <CardTitle className="text-2xl font-bold mb-2">Pro Growth</CardTitle>
              <CardDescription>Comprehensive retail management</CardDescription>
              <div className="mt-6 flex items-baseline justify-center gap-1">
                <span className="text-4xl font-extrabold">₦10,000</span>
                <span className="text-muted-foreground">/month</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pb-8">
              {[
                "Unlimited Products",
                "Qr code support",
                "Sales & Revenue Analytics",
                "Inventory Low-Stock Alerts",
                "Multi-store Support",
                "24/7 Priority Support and Some more other features",
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center">
                    <Check className="h-3 w-3 text-primary" />
                  </div>
                  <span className="text-sm font-medium">{feature}</span>
                </div>
              ))}
            </CardContent>
            <CardFooter>
              <Button asChild className="w-full h-12 text-lg rounded-xl shadow-lg hover:shadow-xl transition-all">
                <Link href="/subscribe">Subscribe Now</Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </section>
  )
}
