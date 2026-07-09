import Link from "next/link"
import { Store } from "lucide-react"
import { Button } from "@/components/ui/button"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Left-hand blinking note that points to login CTA */}
      <div className="absolute right-56 top-1/2 transform -translate-y-1/2 hidden sm:flex items-center gap-2 z-50">
        <div className="blink-text text-sm font-semibold text-amber-700 bg-amber-100/80 px-3 py-1 rounded-full shadow-sm">
          Only login after making subscription
        </div>
        <svg className="w-5 h-5 text-amber-700" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2">
          <Store className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold tracking-tight">A1 RETAIL OPS</span>
        </div>
        <nav className="flex items-center">
          <div className="bg-card/90 dark:bg-gray-800/90 border border-border/60 rounded-lg p-1">
            <Button asChild className="rounded-md px-5 py-2 bg-gradient-to-r from-cyan-500 to-orange-600 hover:from-cyan-600 hover:to-orange-700 text-white shadow-lg text-base font-semibold">
              <Link href="/login">Login</Link>
            </Button>
          </div>
        </nav>
      </div>
    </header>
  )
}
