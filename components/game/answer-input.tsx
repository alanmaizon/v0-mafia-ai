"use client"

import React from "react"

import { useState, useCallback } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface AnswerInputProps {
  onSubmit: (answer: string) => void
  disabled?: boolean
}

export function AnswerInput({ onSubmit, disabled }: AnswerInputProps) {
  const [answer, setAnswer] = useState("")

  const handleSubmit = useCallback(() => {
    if (answer.trim()) {
      onSubmit(answer.trim())
      setAnswer("")
    }
  }, [answer, onSubmit])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="w-full">
      <div
        className={cn(
          "flex gap-1.5 p-1.5 rounded-lg",
          "bg-card/60 backdrop-blur-md border border-border"
        )}
      >
        <Input
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Your answer..."
          maxLength={50}
          disabled={disabled}
          className={cn(
            "flex-1 h-8 text-sm bg-transparent border-0 focus-visible:ring-0",
            "placeholder:text-muted-foreground/50"
          )}
        />
        <Button
          onClick={handleSubmit}
          disabled={!answer.trim() || disabled}
          size="sm"
          className="px-3 h-8 rounded-md text-xs"
        >
          Send
        </Button>
      </div>
    </div>
  )
}
