import { Sparkles } from "lucide-react"

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-16 pb-24 lg:pt-32 lg:pb-40">
      <div className="container relative z-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-8 animate-fade-in">
          <Sparkles className="h-4 w-4" />
          <span>Modernizing Retail Operations</span>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl mb-6 text-balance">
          Manage Your Store <span className="text-primary">Effortlessly</span>
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-muted-foreground mb-10 text-balance">
          A comprehensive management system for inventory, sales, and staff. Isolate your data, scale your business, and
          stay ahead with real-time analytics.
        </p>
        {/* CTAs removed — subscription CTA remains in Pricing section */}
      </div>
      <div className="absolute top-0 left-1/2 -z-10 h-[600px] w-full -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-background to-background opacity-50" />
    </section>
  )
}
