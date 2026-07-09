"use client"

import { cn } from "@/lib/utils"

interface StockLevelBarProps {
  currentStock: number
  lowStockThreshold: number
  className?: string
}

export function StockLevelBar({ currentStock, lowStockThreshold, className }: StockLevelBarProps) {
  // Calculate stock level percentage based on threshold
  // Assume high stock is 3x the threshold, medium is 1.5x the threshold
  const capacity = Math.max(currentStock, lowStockThreshold * 2, 100)
  const percentageOfCapacity = (currentStock / capacity) * 100

  let level: "high" | "medium" | "low" | "out"
  let color: string

  if (currentStock === 0) {
    level = "out"
    color = "bg-gray-400"
  } else if (percentageOfCapacity <= 30) {
    level = "low"
    color = "bg-red-500"
  } else if (percentageOfCapacity <= 70) {
    level = "medium"
    color = "bg-amber-500"
  } else {
    level = "high"
    color = "bg-green-500"
  }

  const getLevelText = () => {
    switch (level) {
      case "out":
        return "Out of Stock"
      case "low":
        return "Low Stock"
      case "medium":
        return "Medium Stock"
      case "high":
        return "High Stock"
    }
  }

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex justify-between items-center text-xs">
        <span className="font-medium">{getLevelText()}</span>
        <span className="text-muted-foreground">{currentStock} units</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={cn("h-2 rounded-full transition-all duration-300", color)}
          style={{ width: `${Math.max(percentageOfCapacity, 5)}%` }}
        />
      </div>
    </div>
  )
}
