"use client"

import { useCallback, useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMultiplayerGame } from "@/hooks/use-multiplayer-game"
import { PlayerSeat } from "./player-seat"
import { QuestionCard } from "./question-card"
import { AnswerInput } from "./answer-input"
import {
  FoxAvatar,
  BearAvatar,
  OwlAvatar,
  RabbitAvatar,
  WolfAvatar,
  DeerAvatar,
} from "./avatars"

// Calculate positions in a circle
function getCirclePositions(count: number, radius: number = 36) {
  const positions: { x: number; y: number }[] = []
  for (let i = 0; i < count; i++) {
    const angle = (i * 2 * Math.PI) / count - Math.PI / 2
    positions.push({
      x: 50 + radius * Math.cos(angle),
      y: 50 + radius * Math.sin(angle),
    })
  }
  return positions
}

// Anonymous player names for gameplay - matches avatars
const ANONYMOUS_NAMES = ["Fox", "Bear", "Owl", "Rabbit", "Wolf", "Deer"]

// Seeded random shuffle to keep positions consistent per room
function seededShuffle<T>(array: T[], seed: string): T[] {
  const result = [...array]
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i)
    hash = hash & hash
  }
  for (let i = result.length - 1; i > 0; i--) {
    hash = ((hash << 5) - hash) + i
    hash = hash & hash
    const j = Math.abs(hash) % (i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

interface MultiplayerGameProps {
  roomCode: string
}

export function MultiplayerGame({ roomCode }: MultiplayerGameProps) {
  const {
    room,
    players,
    answers,
    votes,
    currentPlayerId,
    currentPlayer,
    isHost,
    isLoading,
    error,
    joinRoom,
    startGame,
    submitAnswer,
    castVote,
    continueGame,
    resetGame,
  } = useMultiplayerGame(roomCode)

  const [playerName, setPlayerName] = useState("")
  const [hasJoined, setHasJoined] = useState(false)
  const [selectedVote, setSelectedVote] = useState<string | null>(null)
  const [showAnswers, setShowAnswers] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [hasVoted, setHasVoted] = useState(false)

  // Check if player is already in the room
  useEffect(() => {
    if (currentPlayerId && players.some((p) => p.id === currentPlayerId)) {
      setHasJoined(true)
    }
  }, [currentPlayerId, players])

  // Handle answer display timing
  useEffect(() => {
    if (room?.phase !== "question") {
      setShowAnswers(false)
      setCountdown(null)
      return
    }

    const activePlayers = players.filter((p) => !p.is_eliminated)
    const currentAnswers = answers.filter(
      (a) => a.question_number === room.question_number && a.round === room.round
    )

    // Only show answers when ALL players (including AI) have answered
    if (currentAnswers.length >= activePlayers.length && activePlayers.length > 0) {
      setShowAnswers(true)
      // Start countdown only if not already counting
      setCountdown((prev) => prev === null ? 5 : prev)
    } else {
      setShowAnswers(false)
      setCountdown(null)
    }
  }, [room?.phase, room?.question_number, room?.round, answers, players])

  // Countdown timer
  useEffect(() => {
    if (countdown === null || countdown <= 0) return
    
    const timer = setTimeout(() => {
      setCountdown((prev) => (prev !== null && prev > 0 ? prev - 1 : null))
    }, 1000)
    
    return () => clearTimeout(timer)
  }, [countdown])

  // Reset vote state when phase changes
  useEffect(() => {
    if (room?.phase === "voting") {
      setSelectedVote(null)
      setHasVoted(false)
    }
  }, [room?.phase, room?.round])
  
  // Reset state when question changes
  useEffect(() => {
    setShowAnswers(false)
    setCountdown(null)
  }, [room?.question_number, room?.round])

  const handleJoin = useCallback(async () => {
    if (!playerName.trim()) return
    const success = await joinRoom(playerName.trim())
    if (success) {
      setHasJoined(true)
      localStorage.setItem("mafia-player-name", playerName.trim())
    }
  }, [playerName, joinRoom])

  const handleSubmitAnswer = useCallback(
    async (answer: string) => {
      await submitAnswer(answer)
    },
    [submitAnswer]
  )

  const handleCastVote = useCallback(async () => {
    if (!selectedVote) return
    setHasVoted(true)
    await castVote(selectedVote)
  }, [selectedVote, castVote])

  // Load saved name
  useEffect(() => {
    const savedName = localStorage.getItem("mafia-player-name")
    if (savedName) setPlayerName(savedName)
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-foreground text-xl animate-pulse">Loading...</div>
      </div>
    )
  }

  if (error && !room) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <div className="text-destructive text-xl">{error}</div>
        <Button onClick={() => (window.location.href = "/")}>Back to Home</Button>
      </div>
    )
  }

  // Join screen
  if (!hasJoined) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold text-foreground">
              Join Game
            </h1>
            <p className="text-lg text-muted-foreground">
              Room Code: <span className="font-mono text-primary">{roomCode}</span>
            </p>
          </div>

          <div
            className={cn(
              "p-6 rounded-2xl",
              "bg-card/60 backdrop-blur-md border border-border"
            )}
          >
            <div className="space-y-4">
              <Input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Enter your name"
                maxLength={20}
                className="text-center text-lg bg-transparent"
                onKeyDown={(e) => e.key === "Enter" && handleJoin()}
              />
              <Button
                onClick={handleJoin}
                disabled={!playerName.trim()}
                className="w-full py-6 text-lg font-semibold rounded-xl"
              >
                Join Room
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const positions = getCirclePositions(6)
  const activePlayers = players.filter((p) => !p.is_eliminated)
  const myAnswer = answers.find(
    (a) =>
      a.player_id === currentPlayerId &&
      a.question_number === room?.question_number
  )
  const hasAnswered = !!myAnswer
  const eliminatedPlayer = players.find((p) => p.is_eliminated && room?.phase === "reveal")
  const myVote = votes.find(
    (v) => v.voter_id === currentPlayerId && v.round === room?.round
  )
  
  // Shuffle players during gameplay so AI position is randomized
  // Use room code + round as seed for consistent shuffle within a round
  const isInGame = room?.phase !== "lobby" && room?.phase !== "game-over"
  const shuffledPlayers = isInGame 
    ? seededShuffle(players, `${roomCode}-${room?.round || 1}`)
    : players
  
  // Map avatar types to anonymous names - used during gameplay to hide real identities
  const avatarToName: Record<string, string> = {
    fox: "Fox",
    bear: "Bear", 
    owl: "Owl",
    rabbit: "Rabbit",
    wolf: "Wolf",
    deer: "Deer"
  }
  
  // In lobby: show real names, during game: show avatar names
  const isLobby = room?.phase === "lobby"

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Ambient background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>

      {/* Room code display */}
      <div className="absolute top-4 left-4 z-10">
        <div className="px-4 py-2 rounded-lg bg-card/60 backdrop-blur-md border border-border">
          <span className="text-sm text-muted-foreground">Room: </span>
          <span className="font-mono text-primary font-bold">{roomCode}</span>
        </div>
      </div>

      {/* Round indicator */}
      {room && room.phase !== "lobby" && room.phase !== "game-over" && (
        <div className="absolute top-4 right-4 z-10">
          <div className="px-4 py-2 rounded-lg bg-card/60 backdrop-blur-md border border-border">
            <span className="text-sm text-muted-foreground">Round </span>
            <span className="font-bold text-foreground">{room.round}</span>
          </div>
        </div>
      )}

      {/* Main game area */}
      <div className="relative w-full h-screen flex items-center justify-center">
        <div className="relative w-[85vmin] h-[85vmin] max-w-[500px] max-h-[500px]">
          {/* Player seats */}
          {positions.map((pos, index) => {
            // Use shuffled players during gameplay, original order in lobby
            const player = shuffledPlayers[index]
            const playerAnswer = showAnswers
              ? answers.find(
                  (a) =>
                    a.player_id === player?.id &&
                    a.question_number === room?.question_number
                )?.answer
              : undefined
            
            // Use avatar name during gameplay to hide real identity
            // In lobby: show real name, During game: show avatar-based name
            const displayName = isLobby 
              ? undefined // Show real name in lobby
              : player 
                ? avatarToName[player.avatar] || player.avatar 
                : undefined

            return (
              <PlayerSeat
                key={player?.id || `empty-${index}`}
                player={
                  player
                    ? {
                        id: player.id,
                        name: player.name,
                        avatar: player.avatar,
                        answer: playerAnswer,
                        isAI: player.is_ai,
                        displayName, // Anonymous name during gameplay
                      }
                    : undefined
                }
                position={pos}
                gameState={
                  room?.phase === "lobby"
                    ? "waiting"
                    : room?.phase === "voting"
                    ? "voting"
                    : "question"
                }
                isSelected={selectedVote === player?.id}
                isExiled={player?.is_eliminated}
                showAnswer={showAnswers}
                onSelect={
                  room?.phase === "voting" &&
                  player &&
                  !player.is_eliminated &&
                  player.id !== currentPlayerId &&
                  !hasVoted
                    ? () => setSelectedVote(player.id)
                    : undefined
                }
                animationDelay={index * 100}
                isCurrentPlayer={player?.id === currentPlayerId}
              />
            )
          })}

          {/* Center content */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140px] md:w-[180px]">
            {/* Lobby phase */}
            {room?.phase === "lobby" && (
              <div className="flex flex-col items-center gap-4">
                <div className="text-center mb-2">
                  <p className="text-muted-foreground text-sm">
                    {players.length}/5 players
                  </p>
                </div>
                {isHost ? (
                  <Button
                    size="lg"
                    onClick={startGame}
                    disabled={players.length < 2}
                    className={cn(
                      "px-8 py-4 rounded-full font-semibold",
                      "shadow-[0_0_30px_rgba(167,139,250,0.3)]",
                      "animate-pulse",
                      players.length < 2 && "opacity-50 animate-none"
                    )}
                  >
                    Start Game
                  </Button>
                ) : (
                  <p className="text-muted-foreground text-center">
                    Waiting for host to start...
                  </p>
                )}
              </div>
            )}

            {/* Question phase */}
            {room?.phase === "question" && (
              <div className="flex flex-col items-center gap-3 translate-y-4">
                <QuestionCard
                  question={room.current_question || ""}
                  isVisible={true}
                />
                <div className="text-xs text-muted-foreground">
                  Question {room.question_number}/2
                </div>

                {currentPlayer?.is_eliminated ? (
                  <p className="text-muted-foreground text-xs text-center">
                    You were eliminated
                  </p>
                ) : !hasAnswered ? (
                  <AnswerInput onSubmit={handleSubmitAnswer} />
                ) : showAnswers ? (
                  <p className="text-xs text-muted-foreground text-center">
                    Read the answers...
                  </p>
                ) : (
                  <div className="text-center">
                    <p className="text-muted-foreground text-xs">
                      Waiting for others...
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {answers.filter(
                        (a) => a.question_number === room.question_number && a.round === room.round
                      ).length}
                      /{activePlayers.length} answered
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Voting phase */}
            {room?.phase === "voting" && (
              <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in">
                <div className="px-6 py-4 rounded-2xl bg-card/60 backdrop-blur-xl border border-border text-center">
                  <p className="text-lg font-bold text-foreground mb-1">
                    Who is the AI?
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Click on a player to vote
                  </p>
                </div>
                {!hasVoted && !myVote ? (
                  <Button
                    size="lg"
                    onClick={handleCastVote}
                    disabled={!selectedVote}
                    className={cn(
                      "px-8 py-4 rounded-full font-semibold",
                      "bg-destructive text-destructive-foreground",
                      "disabled:opacity-50",
                      selectedVote && "shadow-[0_0_30px_rgba(255,107,107,0.4)]"
                    )}
                  >
                    Cast Vote
                  </Button>
                ) : (
                  <p className="text-muted-foreground text-sm text-center">
                    Waiting for others to vote...
                    <br />
                    <span className="text-xs">
                      {votes.filter((v) => v.round === room.round).length}/
                      {players.filter((p) => !p.is_eliminated && !p.is_ai).length}{" "}
                      voted
                    </span>
                  </p>
                )}
              </div>
            )}

            {/* Reveal phase */}
            {room?.phase === "reveal" && eliminatedPlayer && (
              <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in">
                <div className="px-6 py-4 rounded-2xl bg-card/60 backdrop-blur-xl border border-border text-center">
                  <p className="text-lg font-bold text-foreground mb-2">
                    {avatarToName[eliminatedPlayer.avatar] || eliminatedPlayer.avatar} was eliminated!
                  </p>
                  <p
                    className={cn(
                      "text-2xl font-bold",
                      eliminatedPlayer.is_ai ? "text-accent" : "text-destructive"
                    )}
                  >
                    {eliminatedPlayer.is_ai ? "AI FOUND!" : "HUMAN"}
                  </p>
                </div>
                {isHost && (
                  <Button onClick={continueGame} className="rounded-full">
                    Continue
                  </Button>
                )}
              </div>
            )}

            {/* Game over */}
            {room?.phase === "game-over" && (
              <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in">
                <div className="px-8 py-6 rounded-2xl bg-card/60 backdrop-blur-xl border border-border text-center">
                  <p className="text-2xl font-bold text-foreground mb-2">
                    Game Over!
                  </p>
                  <p
                    className={cn(
                      "text-3xl font-bold",
                      room.winner === "humans" ? "text-accent" : "text-destructive"
                    )}
                  >
                    {room.winner === "humans" ? "Humans Win!" : "AI Wins!"}
                  </p>
                </div>
                {isHost && (
                  <Button onClick={resetGame} className="rounded-full">
                    Play Again
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Countdown display - outside the circle */}
      {showAnswers && countdown !== null && countdown > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center justify-center w-14 h-14 rounded-full bg-primary/20 border-2 border-primary">
            <span className="text-xl font-bold text-primary">
              {countdown}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {room?.question_number && room.question_number < 2
              ? "Next question..."
              : "Voting starts..."}
          </p>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-destructive/20 border border-destructive text-destructive">
          {error}
        </div>
      )}
    </div>
  )
}
