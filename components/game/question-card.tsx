"use client"

import { cn } from "@/lib/utils"

interface QuestionCardProps {
  question: string
  isVisible: boolean
}

export function QuestionCard({ question, isVisible }: QuestionCardProps) {
  if (!isVisible) return null

  return (
    <div
      className={cn(
        "px-3 py-2 w-full rounded-lg",
        "bg-card/60 backdrop-blur-xl",
        "border border-border",
        "animate-in zoom-in-95 fade-in duration-300"
      )}
    >
      <p className="text-xs md:text-sm font-medium text-center text-foreground text-pretty leading-snug">
        {question}
      </p>
    </div>
  )
}
