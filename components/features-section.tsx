import { LayoutGrid, ShoppingBag, Users, BarChart3, ShieldCheck, Zap } from "lucide-react"

const features = [
  {
    title: "Inventory Management",
    description: "Track stock levels, set low-stock alerts, and manage product details with ease.",
    icon: LayoutGrid,
  },
  {
    title: "Sales Tracking",
    description: "Real-time sales monitoring and reporting. Generate receipts and track revenue instantly.",
    icon: ShoppingBag,
  },
  {
    title: "Multi-Role Access",
    description: "Define owner and staff roles with granular permissions for secure operations.",
    icon: Users,
  },
  {
    title: "Advanced Analytics",
    description: "Visual charts and insights to help you understand your business performance.",
    icon: BarChart3,
  },
  {
    title: "Data Isolation",
    description: "Every store has its own isolated data environment for maximum security.",
    icon: ShieldCheck,
  },
  {
    title: "Fast & Reliable",
    description: "Built on a modern stack for high performance and zero downtime.",
    icon: Zap,
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="py-24 bg-muted/30">
      <div className="container">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-4">Everything You Need to Scale</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Powerful tools designed to simplify your retail business operations.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, idx) => (
            <div key={idx} className="bg-background p-8 rounded-2xl border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
