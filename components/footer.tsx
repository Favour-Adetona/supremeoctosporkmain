import { Store, Mail, Phone, MapPin } from "lucide-react"

export function Footer() {
  return (
    <footer className="bg-muted py-16 border-t">
      <div className="container grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="col-span-1 md:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <Store className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold tracking-tight">RETAIL OPS</span>
          </div>
          <p className="text-muted-foreground max-w-xs leading-relaxed">
            The ultimate retail operations management system designed for modern businesses. Empowering owners and staff
            with the tools they need to succeed.
          </p>
        </div>
        <div className="space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Contact Info</h4>
          <ul className="space-y-3">
            <li className="flex items-center gap-3 text-sm">
              <Mail className="h-4 w-4 text-primary" />
              <span>adetonsfave@gmail.com</span>
            </li>
            <li className="flex items-center gap-3 text-sm">
              <Phone className="h-4 w-4 text-primary" />
              <span>+234 81 2452 8496</span>
            </li>
            <li className="flex items-center gap-3 text-sm">
              <MapPin className="h-4 w-4 text-primary" />
              <span>Oyo state, Nigeria</span>
            </li>
          </ul>
        </div>
        <div className="space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Support</h4>
          <ul className="space-y-3">
            <li>
              <span className="text-sm hover:text-primary cursor-pointer transition-colors">Help Center</span>
            </li>
            <li>
              <span className="text-sm hover:text-primary cursor-pointer transition-colors">Documentation</span>
            </li>
            <li>
              <span className="text-sm hover:text-primary cursor-pointer transition-colors">Terms of Service</span>
            </li>
            <li>
              <span className="text-sm hover:text-primary cursor-pointer transition-colors">Privacy Policy</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="container mt-12 pt-8 border-t text-center text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Retail Operations System. All rights reserved.</p>
      </div>
    </footer>
  )
}
