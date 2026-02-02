"use client"

import { useState, useEffect, useCallback } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { PlayerSeat } from "./player-seat"
import { QuestionCard } from "./question-card"
import type { AvatarType } from "./avatars"

type GameState = "waiting" | "question" | "voting"

interface Player {
  id: string
  name: string
  avatar: AvatarType
  answer?: string
  isAI?: boolean
}

const PLAYERS_DATA: Player[] = [
  { id: "1", name: "Luna", avatar: "fox", answer: "Real Housewives", isAI: false },
  { id: "2", name: "Atlas", avatar: "bear", answer: "Baking shows", isAI: false },
  { id: "3", name: "Nova", avatar: "owl", answer: "90 Day Fiance", isAI: true },
  { id: "4", name: "Sage", avatar: "rabbit", answer: "Love Island", isAI: false },
  { id: "5", name: "River", avatar: "wolf", answer: "The Bachelor", isAI: false },
  { id: "6", name: "Ember", avatar: "deer", answer: "Jersey Shore", isAI: false },
]

const QUESTION = "What's your guilty pleasure TV show?"

// Calculate positions in a circle
function getCirclePosition(index: number, total: number): { x: number; y: number } {
  const angle = (index * 360) / total - 90 // Start from top
  const radius = 38 // Percentage from center
  const x = 50 + radius * Math.cos((angle * Math.PI) / 180)
  const y = 50 + radius * Math.sin((angle * Math.PI) / 180)
  return { x, y }
}

export function GameLobby() {
  const [gameState, setGameState] = useState<GameState>("waiting")
  const [joinedPlayers, setJoinedPlayers] = useState<Player[]>([])
  const [showAnswers, setShowAnswers] = useState(false)
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null)
  const [exiledPlayer, setExiledPlayer] = useState<string | null>(null)
  const [isPulsing, setIsPulsing] = useState(true)

  // Simulate players joining in waiting state
  useEffect(() => {
    if (gameState === "waiting") {
      setJoinedPlayers([])
      setShowAnswers(false)
      setSelectedPlayer(null)
      setExiledPlayer(null)
      setIsPulsing(true)

      const interval = setInterval(() => {
        setJoinedPlayers((prev) => {
          if (prev.length >= PLAYERS_DATA.length) {
            clearInterval(interval)
            return prev
          }
          return [...prev, PLAYERS_DATA[prev.length]]
        })
      }, 600)

      return () => clearInterval(interval)
    }
  }, [gameState])

  // Show answers after question appears
  useEffect(() => {
    if (gameState === "question") {
      setJoinedPlayers(PLAYERS_DATA)
      setShowAnswers(false)
      setSelectedPlayer(null)
      setExiledPlayer(null)

      const timer = setTimeout(() => {
        setShowAnswers(true)
      }, 2000)

      return () => clearTimeout(timer)
    }
  }, [gameState])

  // Reset for voting state
  useEffect(() => {
    if (gameState === "voting") {
      setJoinedPlayers(PLAYERS_DATA)
      setShowAnswers(true)
      setSelectedPlayer(null)
      setExiledPlayer(null)
    }
  }, [gameState])

  const handleVote = useCallback(() => {
    if (selectedPlayer) {
      setExiledPlayer(selectedPlayer)
      setSelectedPlayer(null)
    }
  }, [selectedPlayer])

  const handleStartGame = useCallback(() => {
    if (joinedPlayers.length === PLAYERS_DATA.length) {
      setIsPulsing(false)
      setGameState("question")
    }
  }, [joinedPlayers.length])

  return (
    <div className="relative w-full h-screen bg-background overflow-hidden">
      {/* State tabs */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
        {(["waiting", "question", "voting"] as GameState[]).map((state) => (
          <button
            key={state}
            onClick={() => setGameState(state)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium transition-all duration-300",
              "backdrop-blur-md border",
              gameState === state
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card/50 text-muted-foreground border-border hover:bg-card/80 hover:text-foreground"
            )}
          >
            {state.charAt(0).toUpperCase() + state.slice(1)}
          </button>
        ))}
      </div>

      {/* Game circle container */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-full max-w-3xl aspect-square">
          {/* Player seats */}
          {Array.from({ length: 6 }).map((_, index) => {
            const player = joinedPlayers[index]
            const position = getCirclePosition(index, 6)

            return (
              <PlayerSeat
                key={index}
                player={player}
                position={position}
                gameState={gameState}
                isSelected={selectedPlayer === player?.id}
                isExiled={exiledPlayer === player?.id}
                showAnswer={showAnswers}
                onSelect={() => player && setSelectedPlayer(player.id)}
                animationDelay={index * 150}
              />
            )
          })}

          {/* Center content */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-4">
            {gameState === "waiting" && (
              <>
                {joinedPlayers.length < PLAYERS_DATA.length ? (
                  <div className="text-center">
                    <p className="text-muted-foreground mb-2">
                      Waiting for players...
                    </p>
                    <p className="text-2xl font-bold text-foreground">
                      {joinedPlayers.length} / {PLAYERS_DATA.length}
                    </p>
                  </div>
                ) : (
                  <Button
                    size="lg"
                    onClick={handleStartGame}
                    className={cn(
                      "px-8 py-6 text-lg font-semibold rounded-full",
                      "bg-primary text-primary-foreground",
                      "transition-all duration-300",
                      isPulsing && "animate-pulse shadow-[0_0_40px_rgba(167,139,250,0.5)]"
                    )}
                  >
                    Start Game
                  </Button>
                )}
              </>
            )}

            {gameState === "question" && (
              <QuestionCard question={QUESTION} isVisible={true} />
            )}

            {gameState === "voting" && !exiledPlayer && (
              <div className="flex flex-col items-center gap-4">
                <QuestionCard question={QUESTION} isVisible={true} />
                <div className="mt-4 text-center">
                  <p className="text-muted-foreground mb-3 text-sm">
                    Who do you think is the AI?
                  </p>
                  <Button
                    size="lg"
                    onClick={handleVote}
                    disabled={!selectedPlayer}
                    className={cn(
                      "px-8 py-4 rounded-full font-semibold",
                      "bg-destructive text-destructive-foreground",
                      "transition-all duration-300",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      selectedPlayer && "shadow-[0_0_30px_rgba(255,107,107,0.4)]"
                    )}
                  >
                    Cast Vote
                  </Button>
                </div>
              </div>
            )}

            {gameState === "voting" && exiledPlayer && (
              <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in">
                <div
                  className={cn(
                    "px-6 py-4 rounded-2xl text-center",
                    "bg-card/60 backdrop-blur-xl border border-border"
                  )}
                >
                  <p className="text-sm text-muted-foreground mb-2">
                    The village has spoken!
                  </p>
                  <p className="text-xl font-bold text-foreground">
                    {PLAYERS_DATA.find((p) => p.id === exiledPlayer)?.name} was{" "}
                    {PLAYERS_DATA.find((p) => p.id === exiledPlayer)?.isAI
                      ? "the AI MAFIA!"
                      : "a HUMAN!"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ambient glow effects */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>
    </div>
  )
}
