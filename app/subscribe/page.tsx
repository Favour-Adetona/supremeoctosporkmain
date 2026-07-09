import { SiteHeader } from "@/components/site-header"
import { Footer } from "@/components/footer"
import { SubscriptionForm } from "@/components/subscription-form"
import { Card, CardContent } from "@/components/ui/card"

export default function SubscribePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 container py-12">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold mb-3">Create Your Store</h1>
            <p className="text-muted-foreground">Enter your details and subscribe to unlock all features.</p>
          </div>
          {/* <CHANGE> Wrapped form in card for better visual hierarchy */}
          <Card className="shadow-xl border-2">
            <CardContent className="p-8">
              <SubscriptionForm />
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  )
}
