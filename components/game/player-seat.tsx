"use client"

import { cn } from "@/lib/utils"
import { avatarComponents, type AvatarType } from "./avatars"

interface PlayerSeatProps {
  player?: {
    id: string
    name: string
    avatar: AvatarType
    answer?: string
    isAI?: boolean
    displayName?: string // Anonymous name for gameplay
  }
  position: { x: number; y: number }
  gameState: "waiting" | "question" | "voting"
  isSelected?: boolean
  isExiled?: boolean
  showAnswer?: boolean
  onSelect?: () => void
  animationDelay?: number
  isCurrentPlayer?: boolean
  hideAvatar?: boolean // Hide avatar in lobby to not reveal AI
}

export function PlayerSeat({
  player,
  position,
  gameState,
  isSelected,
  isExiled,
  showAnswer,
  onSelect,
  animationDelay = 0,
  isCurrentPlayer,
  hideAvatar = false,
}: PlayerSeatProps) {
  const AvatarComponent = player ? avatarComponents[player.avatar] : null
  const isLobby = gameState === "waiting"

  return (
    <div
      className={cn(
        "absolute flex flex-col items-center gap-2 transition-all duration-500",
        "-translate-x-1/2 -translate-y-1/2"
      )}
      style={{
        left: `${position.x}%`,
        top: `${position.y}%`,
        animationDelay: `${animationDelay}ms`,
      }}
    >
      {/* Avatar container */}
      <button
        onClick={gameState === "voting" && player && !isExiled ? onSelect : undefined}
        disabled={gameState !== "voting" || !player || isExiled}
        className={cn(
          "relative rounded-full p-1 md:p-2 transition-all duration-300",
          player ? "animate-in fade-in zoom-in" : "",
          gameState === "voting" && player && !isExiled && [
            "cursor-pointer hover:scale-110",
            "hover:shadow-[0_0_30px_rgba(167,139,250,0.5)]",
          ],
          isSelected && "ring-4 ring-primary shadow-[0_0_40px_rgba(167,139,250,0.6)]",
          isExiled && "ring-4 ring-destructive opacity-50"
        )}
        style={{ animationDelay: `${animationDelay}ms` }}
      >
        {player && AvatarComponent && !isLobby ? (
          <div className="relative">
            <div className="w-12 h-12 md:w-16 md:h-16">
              <AvatarComponent size={64} />
            </div>
            {isExiled && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={cn(
                  "px-1.5 py-0.5 text-[10px] md:text-xs font-bold rounded",
                  player.isAI 
                    ? "bg-destructive text-destructive-foreground" 
                    : "bg-accent text-accent-foreground"
                )}>
                  {player.isAI ? "AI" : "HUMAN"}
                </span>
              </div>
            )}
          </div>
        ) : player && isLobby ? (
          <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-primary/20 border-2 border-primary/40 flex items-center justify-center">
            <span className="text-primary font-bold text-lg md:text-xl">
              {player.name.charAt(0).toUpperCase()}
            </span>
          </div>
        ) : (
          <div className="w-12 h-12 md:w-16 md:h-16 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center">
            <span className="text-muted-foreground/50 text-lg md:text-2xl">?</span>
          </div>
        )}
      </button>

      {/* Player name - use displayName during gameplay to hide identity */}
      {player && (
        <span className={cn(
          "text-xs font-medium text-foreground animate-in fade-in",
          isExiled && "line-through opacity-50",
          isCurrentPlayer && "text-primary font-bold"
        )}
        style={{ animationDelay: `${animationDelay + 100}ms` }}
        >
          {player.displayName || player.name}{isCurrentPlayer && " (You)"}
        </span>
      )}

      {/* Answer card */}
      {player && showAnswer && player.answer && (
        <div
          className={cn(
            "mt-0.5 px-2 py-1 md:px-3 md:py-1.5 max-w-[100px] md:max-w-[120px] rounded-md",
            "bg-card/80 backdrop-blur-md border border-border",
            "text-[10px] md:text-xs text-center text-card-foreground leading-tight",
            "animate-in slide-in-from-bottom-2 fade-in",
            gameState === "voting" && "opacity-70"
          )}
          style={{ animationDelay: `${animationDelay + 200}ms` }}
        >
          {player.answer}
        </div>
      )}
    </div>
  )
}
