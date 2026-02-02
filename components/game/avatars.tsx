"use client"

import { cn } from "@/lib/utils"

interface AvatarProps {
  className?: string
  size?: number
}

export function FoxAvatar({ className, size = 80 }: AvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={cn("", className)}
    >
      {/* Triangle body */}
      <polygon points="40,10 70,65 10,65" fill="#FF6B6B" />
      {/* Left ear */}
      <polygon points="20,30 28,18 32,32" fill="#FF6B6B" stroke="white" strokeWidth="2" />
      {/* Right ear */}
      <polygon points="60,30 52,18 48,32" fill="#FF6B6B" stroke="white" strokeWidth="2" />
      {/* Eyes */}
      <circle cx="32" cy="40" r="3" fill="white" />
      <circle cx="48" cy="40" r="3" fill="white" />
      {/* Nose line */}
      <line x1="40" y1="45" x2="40" y2="52" stroke="white" strokeWidth="2" />
    </svg>
  )
}

export function BearAvatar({ className, size = 80 }: AvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={cn("", className)}
    >
      {/* Hexagon body */}
      <polygon points="40,8 65,22 65,52 40,66 15,52 15,22" fill="#4ECDC4" />
      {/* Left ear */}
      <circle cx="20" cy="18" r="8" fill="#4ECDC4" stroke="white" strokeWidth="2" />
      {/* Right ear */}
      <circle cx="60" cy="18" r="8" fill="#4ECDC4" stroke="white" strokeWidth="2" />
      {/* Eyes */}
      <circle cx="30" cy="35" r="4" fill="white" />
      <circle cx="50" cy="35" r="4" fill="white" />
      {/* Nose */}
      <circle cx="40" cy="48" r="3" fill="white" />
    </svg>
  )
}

export function OwlAvatar({ className, size = 80 }: AvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={cn("", className)}
    >
      {/* Diamond body */}
      <polygon points="40,5 70,40 40,75 10,40" fill="#FFE66D" />
      {/* Left eye */}
      <circle cx="30" cy="38" r="10" fill="white" stroke="white" strokeWidth="2" />
      <circle cx="30" cy="38" r="4" fill="#1a1a2e" />
      {/* Right eye */}
      <circle cx="50" cy="38" r="10" fill="white" stroke="white" strokeWidth="2" />
      <circle cx="50" cy="38" r="4" fill="#1a1a2e" />
      {/* Beak */}
      <polygon points="40,48 36,54 44,54" fill="white" />
    </svg>
  )
}

export function RabbitAvatar({ className, size = 80 }: AvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={cn("", className)}
    >
      {/* Circle body */}
      <circle cx="40" cy="45" r="28" fill="#A78BFA" />
      {/* Left ear */}
      <ellipse cx="28" cy="15" rx="6" ry="18" fill="#A78BFA" stroke="white" strokeWidth="2" />
      {/* Right ear */}
      <ellipse cx="52" cy="15" rx="6" ry="18" fill="#A78BFA" stroke="white" strokeWidth="2" />
      {/* Eyes */}
      <circle cx="32" cy="42" r="3" fill="white" />
      <circle cx="48" cy="42" r="3" fill="white" />
      {/* Nose */}
      <ellipse cx="40" cy="52" rx="3" ry="2" fill="white" />
    </svg>
  )
}

export function WolfAvatar({ className, size = 80 }: AvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={cn("", className)}
    >
      {/* Pentagon body */}
      <polygon points="40,10 68,30 58,65 22,65 12,30" fill="#60A5FA" />
      {/* Left ear */}
      <polygon points="18,28 26,8 30,28" fill="#60A5FA" stroke="white" strokeWidth="2" />
      {/* Right ear */}
      <polygon points="62,28 54,8 50,28" fill="#60A5FA" stroke="white" strokeWidth="2" />
      {/* Eyes */}
      <circle cx="30" cy="38" r="3" fill="white" />
      <circle cx="50" cy="38" r="3" fill="white" />
      {/* Snout line */}
      <line x1="40" y1="45" x2="40" y2="55" stroke="white" strokeWidth="2" />
      <line x1="35" y1="55" x2="45" y2="55" stroke="white" strokeWidth="2" />
    </svg>
  )
}

export function DeerAvatar({ className, size = 80 }: AvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={cn("", className)}
    >
      {/* Octagon body */}
      <polygon points="28,10 52,10 68,26 68,50 52,66 28,66 12,50 12,26" fill="#34D399" />
      {/* Left antler */}
      <path d="M22,22 L18,8 M18,8 L12,12 M18,8 L24,10" stroke="white" strokeWidth="2" fill="none" />
      {/* Right antler */}
      <path d="M58,22 L62,8 M62,8 L68,12 M62,8 L56,10" stroke="white" strokeWidth="2" fill="none" />
      {/* Eyes */}
      <circle cx="32" cy="38" r="3" fill="white" />
      <circle cx="48" cy="38" r="3" fill="white" />
      {/* Nose */}
      <circle cx="40" cy="50" r="3" fill="white" />
    </svg>
  )
}

export const avatarComponents = {
  fox: FoxAvatar,
  bear: BearAvatar,
  owl: OwlAvatar,
  rabbit: RabbitAvatar,
  wolf: WolfAvatar,
  deer: DeerAvatar,
} as const

export type AvatarType = keyof typeof avatarComponents
