"use client"

import { useState, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import {
  FoxAvatar,
  BearAvatar,
  OwlAvatar,
  RabbitAvatar,
  WolfAvatar,
  DeerAvatar,
} from "@/components/game/avatars"

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export default function Home() {
  const router = useRouter()
  const supabase = createClient()
  const [mode, setMode] = useState<"menu" | "create" | "join">("menu")
  const [playerName, setPlayerName] = useState("")
  const [joinCode, setJoinCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load saved name
  useEffect(() => {
    const savedName = localStorage.getItem("mafia-player-name")
    if (savedName) setPlayerName(savedName)
  }, [])

  // Ensure player has an ID
  useEffect(() => {
    if (!localStorage.getItem("mafia-player-id")) {
      localStorage.setItem("mafia-player-id", crypto.randomUUID())
    }
  }, [])

  const handleCreateRoom = useCallback(async () => {
    if (!playerName.trim()) {
      setError("Please enter your name")
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const playerId = localStorage.getItem("mafia-player-id")
      const code = generateRoomCode()

      // Create room
      const { data: roomData, error: roomError } = await supabase
        .from("game_rooms")
        .insert({ code, phase: "lobby" })
        .select()
        .single()

      if (roomError) throw roomError

      // Add host player using upsert to handle existing player ID
      const { error: playerError } = await supabase.from("game_players").upsert({
        room_id: roomData.id,
        id: playerId,
        name: playerName.trim(),
        avatar: "fox",
        is_host: true,
        is_ai: false,
        is_eliminated: false,
      }, { onConflict: "id" })

      if (playerError) throw playerError

      localStorage.setItem("mafia-player-name", playerName.trim())
      router.push(`/room/${code}`)
    } catch (err) {
      setError("Failed to create room. Please try again.")
      setIsLoading(false)
    }
  }, [playerName, router, supabase])

  const handleJoinRoom = useCallback(async () => {
    if (!playerName.trim()) {
      setError("Please enter your name")
      return
    }
    if (!joinCode.trim()) {
      setError("Please enter a room code")
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      // Check if room exists
      const { data: roomData, error: roomError } = await supabase
        .from("game_rooms")
        .select("*")
        .eq("code", joinCode.trim().toUpperCase())
        .single()

      if (roomError || !roomData) {
        setError("Room not found")
        setIsLoading(false)
        return
      }

      if (roomData.phase !== "lobby") {
        setError("Game already in progress")
        setIsLoading(false)
        return
      }

      localStorage.setItem("mafia-player-name", playerName.trim())
      router.push(`/room/${joinCode.trim().toUpperCase()}`)
    } catch (err) {
      setError("Failed to join room. Please try again.")
      setIsLoading(false)
    }
  }, [playerName, joinCode, router, supabase])

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      {/* Animated avatars in background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-10">
        <div
          className="absolute top-[10%] left-[10%] animate-pulse"
        >
          <FoxAvatar size={120} />
        </div>
        <div
          className="absolute top-[20%] right-[15%] animate-pulse"
          style={{ animationDelay: "0.5s" }}
        >
          <BearAvatar size={100} />
        </div>
        <div
          className="absolute bottom-[30%] left-[20%] animate-pulse"
          style={{ animationDelay: "1s" }}
        >
          <OwlAvatar size={90} />
        </div>
        <div
          className="absolute bottom-[15%] right-[25%] animate-pulse"
          style={{ animationDelay: "1.5s" }}
        >
          <RabbitAvatar size={110} />
        </div>
        <div
          className="absolute top-[40%] left-[5%] animate-pulse"
          style={{ animationDelay: "2s" }}
        >
          <WolfAvatar size={80} />
        </div>
        <div
          className="absolute bottom-[40%] right-[8%] animate-pulse"
          style={{ animationDelay: "2.5s" }}
        >
          <DeerAvatar size={95} />
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 w-full max-w-md space-y-8">
        {/* Logo/Title */}
        <div className="text-center space-y-4">
          <h1 className="text-5xl font-bold text-foreground tracking-tight">
            Mafia <span className="text-primary">AI</span>
          </h1>
          <p className="text-lg text-muted-foreground text-balance">
            A social deduction game where one player is secretly an AI. Can you
            find the imposter?
          </p>
        </div>

        {/* Menu */}
        {mode === "menu" && (
          <div className="space-y-4 animate-in fade-in">
            <Button
              onClick={() => setMode("create")}
              className="w-full py-6 text-lg font-semibold rounded-xl"
            >
              Create Room
            </Button>
            <Button
              onClick={() => setMode("join")}
              variant="outline"
              className="w-full py-6 text-lg font-semibold rounded-xl bg-transparent"
            >
              Join Room
            </Button>
            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-4 bg-background text-muted-foreground text-sm">
                  or
                </span>
              </div>
            </div>
            <Button
              onClick={() => router.push("/demo")}
              variant="ghost"
              className="w-full py-4 text-muted-foreground hover:text-foreground"
            >
              Play Demo (Single Player)
            </Button>
          </div>
        )}

        {/* Create Room */}
        {mode === "create" && (
          <div
            className={cn(
              "p-6 rounded-2xl animate-in fade-in slide-in-from-bottom-4",
              "bg-card/60 backdrop-blur-md border border-border"
            )}
          >
            <h2 className="text-xl font-semibold text-foreground mb-4">
              Create New Room
            </h2>
            <div className="space-y-4">
              <Input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Your name"
                maxLength={20}
                className="text-lg bg-transparent"
              />
              <Button
                onClick={handleCreateRoom}
                disabled={isLoading || !playerName.trim()}
                className="w-full py-6 text-lg font-semibold rounded-xl"
              >
                {isLoading ? "Creating..." : "Create Room"}
              </Button>
              <Button
                onClick={() => {
                  setMode("menu")
                  setError(null)
                }}
                variant="ghost"
                className="w-full"
              >
                Back
              </Button>
            </div>
          </div>
        )}

        {/* Join Room */}
        {mode === "join" && (
          <div
            className={cn(
              "p-6 rounded-2xl animate-in fade-in slide-in-from-bottom-4",
              "bg-card/60 backdrop-blur-md border border-border"
            )}
          >
            <h2 className="text-xl font-semibold text-foreground mb-4">
              Join Room
            </h2>
            <div className="space-y-4">
              <Input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Your name"
                maxLength={20}
                className="text-lg bg-transparent"
              />
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Room code"
                maxLength={6}
                className="text-center text-lg font-mono tracking-widest uppercase bg-transparent"
              />
              <Button
                onClick={handleJoinRoom}
                disabled={isLoading || !playerName.trim() || !joinCode.trim()}
                className="w-full py-6 text-lg font-semibold rounded-xl"
              >
                {isLoading ? "Joining..." : "Join Room"}
              </Button>
              <Button
                onClick={() => {
                  setMode("menu")
                  setError(null)
                }}
                variant="ghost"
                className="w-full"
              >
                Back
              </Button>
            </div>
          </div>
        )}

        {/* Error display */}
        {error && (
          <div className="text-center text-destructive text-sm animate-in fade-in">
            {error}
          </div>
        )}

        {/* How to play */}
        <div className="pt-4">
          <details className="group">
            <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors list-none flex items-center justify-center gap-2">
              <span>How to Play</span>
              <svg
                className="w-4 h-4 transition-transform group-open:rotate-180"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </summary>
            <div className="mt-4 p-4 rounded-xl bg-card/40 border border-border text-sm text-muted-foreground space-y-2">
              <p>
                <strong className="text-foreground">1.</strong> 2-5 humans join a
                room together
              </p>
              <p>
                <strong className="text-foreground">2.</strong> When the game
                starts, a secret AI player joins
              </p>
              <p>
                <strong className="text-foreground">3.</strong> Everyone answers 2
                questions each round
              </p>
              <p>
                <strong className="text-foreground">4.</strong> Vote to eliminate
                who you think is the AI
              </p>
              <p>
                <strong className="text-foreground">5.</strong> Humans win if they
                find the AI. AI wins if it survives!
              </p>
            </div>
          </details>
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
