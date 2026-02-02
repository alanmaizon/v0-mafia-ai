"use client"

import { useState, useCallback, useEffect } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { PlayerSeat } from "./player-seat"
import { QuestionCard } from "./question-card"
import { AnswerInput } from "./answer-input"
import type { AvatarType } from "./avatars"

// Demo questions
const DEMO_QUESTIONS = [
  "What's your guilty pleasure TV show?",
  "If you could have dinner with anyone, dead or alive, who would it be?",
  "What's the weirdest food combination you secretly enjoy?",
  "What's a skill you wish you had?",
  "What's your go-to karaoke song?",
  "If you won the lottery, what's the first thing you'd buy?",
]

// Demo players (simulated)
const DEMO_PLAYERS: Array<{
  id: string
  name: string
  avatar: AvatarType
  isAI: boolean
}> = [
  { id: "player-1", name: "You", avatar: "fox", isAI: false },
  { id: "player-2", name: "Alex", avatar: "bear", isAI: false },
  { id: "player-3", name: "Jordan", avatar: "owl", isAI: true }, // This is the AI!
  { id: "player-4", name: "Sam", avatar: "rabbit", isAI: false },
  { id: "player-5", name: "Casey", avatar: "wolf", isAI: false },
]

// Simulated human answers for demo
const HUMAN_ANSWERS: Record<string, string[]> = {
  "What's your guilty pleasure TV show?": [
    "The Bachelor, don't judge me",
    "I watch cooking shows for hours",
    "Those true crime documentaries",
    "Reality TV, especially dating shows",
  ],
  "If you could have dinner with anyone, dead or alive, who would it be?": [
    "My grandma, I miss her cooking",
    "Einstein, I have so many questions",
    "Beyonce, obviously",
    "Robin Williams, he seemed so kind",
  ],
  "What's the weirdest food combination you secretly enjoy?": [
    "Fries dipped in milkshake",
    "Peanut butter on burgers",
    "Hot sauce on everything including cereal",
    "Pickle and cream cheese sandwiches",
  ],
  "What's a skill you wish you had?": [
    "Playing guitar or any instrument really",
    "Speaking multiple languages",
    "Being able to do a backflip",
    "Cooking without burning everything",
  ],
  "What's your go-to karaoke song?": [
    "Bohemian Rhapsody, the full thing",
    "Mr. Brightside, every time",
    "Sweet Caroline, bah bah bah",
    "Dancing Queen, I go all out",
  ],
  "If you won the lottery, what's the first thing you'd buy?": [
    "Pay off my student loans first",
    "A house for my parents",
    "Probably a ridiculous car tbh",
    "I'd travel for a year straight",
  ],
}

type GamePhase = "lobby" | "question" | "voting" | "reveal" | "game-over"

interface PlayerState {
  id: string
  name: string
  avatar: AvatarType
  isAI: boolean
  isEliminated: boolean
  answer?: string
}

function getCirclePosition(index: number, total: number): { x: number; y: number } {
  const angle = (index * 360) / total - 90
  const radius = 38
  const x = 50 + radius * Math.cos((angle * Math.PI) / 180)
  const y = 50 + radius * Math.sin((angle * Math.PI) / 180)
  return { x, y }
}

export function GameDemo() {
  const [phase, setPhase] = useState<GamePhase>("lobby")
  const [players, setPlayers] = useState<PlayerState[]>([])
  const [currentQuestion, setCurrentQuestion] = useState<string>("")
  const [usedQuestions, setUsedQuestions] = useState<string[]>([])
  const [roundNumber, setRoundNumber] = useState(0)
  const [questionsThisRound, setQuestionsThisRound] = useState(0)
  const [selectedVote, setSelectedVote] = useState<string | null>(null)
  const [eliminatedPlayer, setEliminatedPlayer] = useState<PlayerState | null>(null)
  const [winner, setWinner] = useState<"humans" | "ai" | null>(null)
  const [hasAnswered, setHasAnswered] = useState(false)
  const [showAnswers, setShowAnswers] = useState(false)
  const [isLoadingAI, setIsLoadingAI] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)

  // Initialize players
  const startGame = useCallback(() => {
    const initialPlayers = DEMO_PLAYERS.map((p) => ({
      ...p,
      isEliminated: false,
      answer: undefined,
    }))
    setPlayers(initialPlayers)
    setPhase("question")
    setRoundNumber(1)
    setQuestionsThisRound(1)
    selectNewQuestion()
  }, [])

  // Select a random unused question
  const selectNewQuestion = useCallback(() => {
    const available = DEMO_QUESTIONS.filter((q) => !usedQuestions.includes(q))
    if (available.length === 0) {
      // Reset if we've used all questions
      setUsedQuestions([])
      const randomQ = DEMO_QUESTIONS[Math.floor(Math.random() * DEMO_QUESTIONS.length)]
      setCurrentQuestion(randomQ)
      setUsedQuestions([randomQ])
    } else {
      const randomQ = available[Math.floor(Math.random() * available.length)]
      setCurrentQuestion(randomQ)
      setUsedQuestions((prev) => [...prev, randomQ])
    }
    setHasAnswered(false)
    setShowAnswers(false)
    setPlayers((prev) => prev.map((p) => ({ ...p, answer: undefined })))
  }, [usedQuestions])

  // Generate AI answer
  const generateAIAnswer = useCallback(async (question: string): Promise<string> => {
    setIsLoadingAI(true)
    try {
      const response = await fetch("/api/ai-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          otherAnswers: players
            .filter((p) => !p.isAI && p.answer)
            .map((p) => p.answer),
        }),
      })
      
      if (response.ok) {
        const data = await response.json()
        return data.answer
      }
    } catch (e) {
      console.log("[v0] AI answer generation failed, using fallback")
    } finally {
      setIsLoadingAI(false)
    }
    
    // Fallback answers if API fails
    const fallbacks = HUMAN_ANSWERS[question] || ["I think that's a great question"]
    return fallbacks[Math.floor(Math.random() * fallbacks.length)]
  }, [players])

  // Submit player answer
  const submitAnswer = useCallback(
    async (answer: string) => {
      setHasAnswered(true)

      // Set player's answer
      setPlayers((prev) =>
        prev.map((p) => (p.id === "player-1" ? { ...p, answer } : p))
      )

      // Simulate other players answering with delays
      const activePlayers = players.filter((p) => !p.isEliminated && p.id !== "player-1")
      
      for (let i = 0; i < activePlayers.length; i++) {
        const player = activePlayers[i]
        await new Promise((r) => setTimeout(r, 500 + Math.random() * 1000))

        let playerAnswer: string
        if (player.isAI) {
          playerAnswer = await generateAIAnswer(currentQuestion)
        } else {
          const answers = HUMAN_ANSWERS[currentQuestion] || ["Hmm, interesting question!"]
          playerAnswer = answers[Math.floor(Math.random() * answers.length)]
        }

        setPlayers((prev) =>
          prev.map((p) => (p.id === player.id ? { ...p, answer: playerAnswer } : p))
        )
      }

      // Show answers after a short delay
      await new Promise((r) => setTimeout(r, 500))
      setShowAnswers(true)

      // Start 7 second countdown
      setCountdown(7)
      for (let i = 6; i >= 0; i--) {
        await new Promise((r) => setTimeout(r, 1000))
        setCountdown(i)
      }
      setCountdown(null)
      
      if (questionsThisRound < 2) {
        setQuestionsThisRound((prev) => prev + 1)
        selectNewQuestion()
      } else {
        setPhase("voting")
      }
    },
    [players, currentQuestion, questionsThisRound, generateAIAnswer, selectNewQuestion]
  )

  // Cast vote
  const castVote = useCallback(() => {
    if (!selectedVote) return

    const votedPlayer = players.find((p) => p.id === selectedVote)
    if (!votedPlayer) return

    setEliminatedPlayer(votedPlayer)
    setPhase("reveal")

    // After reveal, check win condition
    setTimeout(() => {
      const newPlayers = players.map((p) =>
        p.id === selectedVote ? { ...p, isEliminated: true } : p
      )
      setPlayers(newPlayers)

      const activeHumans = newPlayers.filter((p) => !p.isEliminated && !p.isAI)
      const aiEliminated = newPlayers.find((p) => p.isAI)?.isEliminated

      if (aiEliminated) {
        setWinner("humans")
        setPhase("game-over")
      } else if (activeHumans.length <= 1) {
        setWinner("ai")
        setPhase("game-over")
      } else {
        // Continue to next round
        setRoundNumber((prev) => prev + 1)
        setQuestionsThisRound(1)
        setSelectedVote(null)
        setEliminatedPlayer(null)
        selectNewQuestion()
        setPhase("question")
      }
    }, 3000)
  }, [selectedVote, players, selectNewQuestion])

  // Reset game
  const resetGame = useCallback(() => {
    setPhase("lobby")
    setPlayers([])
    setCurrentQuestion("")
    setUsedQuestions([])
    setRoundNumber(0)
    setQuestionsThisRound(0)
    setSelectedVote(null)
    setEliminatedPlayer(null)
    setWinner(null)
    setHasAnswered(false)
    setShowAnswers(false)
    setCountdown(null)
  }, [])

  // Lobby view
  if (phase === "lobby") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-6 max-w-md">
          <h1 className="text-4xl font-bold text-foreground">
            Mafia <span className="text-primary">AI</span>
          </h1>
          <p className="text-muted-foreground text-balance">
            One of the players is secretly an AI. Answer questions, read the room, and vote to eliminate the imposter!
          </p>
          
          <div className="p-6 rounded-2xl bg-card/60 backdrop-blur-md border border-border">
            <p className="text-sm text-muted-foreground mb-4">
              Demo Mode: Play against 4 simulated players (one is AI)
            </p>
            <Button
              size="lg"
              onClick={startGame}
              className={cn(
                "w-full py-6 text-lg font-semibold rounded-xl",
                "animate-pulse shadow-[0_0_40px_rgba(167,139,250,0.3)]"
              )}
            >
              Start Demo Game
            </Button>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.location.href = "/"}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Back to Menu
          </Button>
        </div>
      </div>
    )
  }

  // Game view
  return (
    <div className="relative w-full h-screen bg-background overflow-hidden">
      {/* Phase indicator */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
        <div className="px-6 py-2 rounded-full bg-card/60 backdrop-blur-md border border-border">
          <p className="text-sm font-medium text-foreground">
            {phase === "question" && `Round ${roundNumber} - Question ${questionsThisRound}/2`}
            {phase === "voting" && `Round ${roundNumber} - Vote!`}
            {phase === "reveal" && "Revealing..."}
            {phase === "game-over" && (winner === "humans" ? "Humans Win!" : "AI Wins!")}
          </p>
        </div>
      </div>

      {/* Game circle */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-full max-w-3xl aspect-square">
          {/* Player seats */}
          {players.map((player, index) => {
            const position = getCirclePosition(index, players.length)
            return (
              <PlayerSeat
                key={player.id}
                player={{
                  id: player.id,
                  name: player.name,
                  avatar: player.avatar,
                  answer: player.answer,
                  isAI: player.isAI,
                }}
                position={position}
                gameState={phase === "question" ? "question" : "voting"}
                isSelected={selectedVote === player.id}
                isExiled={player.isEliminated}
                showAnswer={showAnswers || phase === "voting" || phase === "reveal" || phase === "game-over"}
                onSelect={() => {
                  if (phase === "voting" && player.id !== "player-1" && !player.isEliminated) {
                    setSelectedVote(player.id)
                  }
                }}
                animationDelay={index * 100}
                isCurrentPlayer={player.id === "player-1"}
              />
            )
          })}

          {/* Center content */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-4 w-full max-w-md px-4">
            {/* Question phase */}
            {phase === "question" && (
              <>
                <QuestionCard question={currentQuestion} isVisible={true} />
                {!hasAnswered ? (
                  <AnswerInput onSubmit={submitAnswer} />
                ) : showAnswers && countdown !== null ? (
                  <div className="flex flex-col items-center gap-3 animate-in fade-in">
                    <p className="text-sm text-muted-foreground">
                      Read the answers and spot the AI...
                    </p>
                    <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 border-2 border-primary">
                      <span className="text-2xl font-bold text-primary">{countdown}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {questionsThisRound < 2 ? "Next question in..." : "Voting starts in..."}
                    </p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-muted-foreground">
                      {isLoadingAI ? "AI is thinking..." : "Waiting for others..."}
                    </p>
                  </div>
                )}
              </>
            )}

            {/* Voting phase */}
            {phase === "voting" && (
              <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in">
                <div className="px-8 py-6 rounded-2xl bg-card/60 backdrop-blur-xl border border-border text-center">
                  <p className="text-2xl font-bold text-foreground mb-2">
                    Who do you think is the AI?
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Click on a player to select them
                  </p>
                </div>
                <Button
                  size="lg"
                  onClick={castVote}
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
              </div>
            )}

            {/* Reveal phase */}
            {phase === "reveal" && eliminatedPlayer && (
              <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in">
                <div className="px-8 py-6 rounded-2xl bg-card/60 backdrop-blur-xl border border-border text-center">
                  <p className="text-sm text-muted-foreground mb-2">
                    The village has spoken!
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {eliminatedPlayer.name} was{" "}
                    <span className={eliminatedPlayer.isAI ? "text-destructive" : "text-accent"}>
                      {eliminatedPlayer.isAI ? "the AI MAFIA!" : "a HUMAN!"}
                    </span>
                  </p>
                </div>
              </div>
            )}

            {/* Game over */}
            {phase === "game-over" && (
              <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in">
                <div className="px-8 py-6 rounded-2xl bg-card/60 backdrop-blur-xl border border-border text-center">
                  <p className="text-lg text-muted-foreground mb-2">Game Over</p>
                  <p className={cn(
                    "text-3xl font-bold",
                    winner === "humans" ? "text-accent" : "text-destructive"
                  )}>
                    {winner === "humans" ? "Humans Win!" : "AI Wins!"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {winner === "humans" ? "You found the imposter!" : "The AI fooled you!"}
                  </p>
                </div>
                <Button
                  size="lg"
                  onClick={resetGame}
                  className="px-8 py-4 rounded-full font-semibold"
                >
                  Play Again
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ambient glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>
    </div>
  )
}
