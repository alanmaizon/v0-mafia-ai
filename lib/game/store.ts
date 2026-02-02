"use client"

import { create } from "zustand"
import type { GameStore, GamePhase, Player, Answer, Vote } from "./types"
import { getRandomQuestion, resetQuestions } from "./questions"
import type { AvatarType } from "@/components/game/avatars"

const QUESTIONS_PER_ROUND = 2
const AVATARS: AvatarType[] = ["fox", "bear", "owl", "rabbit", "wolf", "deer"]
const AI_NAMES = ["Nova", "Echo", "Cipher", "Nexus", "Pulse", "Helix"]
const HUMAN_NAMES = ["Luna", "Atlas", "Sage", "River", "Ember", "Quinn", "Phoenix", "Orion"]

function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

function generatePlayerId(): string {
  return `player-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
}

function getAvailableAvatar(usedAvatars: AvatarType[]): AvatarType {
  const available = AVATARS.filter(a => !usedAvatars.includes(a))
  return available[Math.floor(Math.random() * available.length)] || AVATARS[0]
}

function getRandomAIName(usedNames: string[]): string {
  const available = AI_NAMES.filter(n => !usedNames.includes(n))
  return available[Math.floor(Math.random() * available.length)] || AI_NAMES[0]
}

const initialState: Omit<GameStore, keyof import("./types").GameActions> = {
  roomId: "",
  hostId: null,
  phase: "lobby",
  roundNumber: 0,
  questionsThisRound: 0,
  players: [],
  currentPlayerId: null,
  currentQuestion: null,
  answers: [],
  votes: [],
  eliminatedPlayerId: null,
  winner: null,
  phaseStartTime: null,
  answerDeadline: null,
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialState,

  createRoom: (hostName: string, hostAvatar: AvatarType) => {
    const roomId = generateRoomId()
    const hostId = generatePlayerId()
    
    const host: Player = {
      id: hostId,
      name: hostName,
      avatar: hostAvatar,
      isAI: false,
      isEliminated: false,
      isHost: true,
    }

    set({
      roomId,
      hostId,
      phase: "lobby",
      players: [host],
      currentPlayerId: hostId,
    })

    return roomId
  },

  joinRoom: (roomId: string, name: string, avatar: AvatarType) => {
    const state = get()
    if (state.phase !== "lobby") return
    if (state.players.length >= 6) return
    
    const playerId = generatePlayerId()
    const usedAvatars = state.players.map(p => p.avatar)
    const finalAvatar = usedAvatars.includes(avatar) ? getAvailableAvatar(usedAvatars) : avatar

    const player: Player = {
      id: playerId,
      name,
      avatar: finalAvatar,
      isAI: false,
      isEliminated: false,
    }

    set({
      players: [...state.players, player],
    })

    return playerId
  },

  leaveRoom: (playerId: string) => {
    const state = get()
    set({
      players: state.players.filter(p => p.id !== playerId),
    })
  },

  startGame: () => {
    const state = get()
    if (state.players.length < 3) return // Need at least 3 players
    
    resetQuestions()
    
    // Add AI player with random position
    const usedAvatars = state.players.map(p => p.avatar)
    const usedNames = state.players.map(p => p.name)
    const aiAvatar = getAvailableAvatar(usedAvatars)
    const aiName = getRandomAIName(usedNames)
    
    const aiPlayer: Player = {
      id: `ai-${Date.now()}`,
      name: aiName,
      avatar: aiAvatar,
      isAI: true,
      isEliminated: false,
    }

    // Insert AI at random position
    const playersWithAI = [...state.players]
    const insertIndex = Math.floor(Math.random() * (playersWithAI.length + 1))
    playersWithAI.splice(insertIndex, 0, aiPlayer)

    const firstQuestion = getRandomQuestion()

    set({
      players: playersWithAI,
      phase: "question",
      roundNumber: 1,
      questionsThisRound: 1,
      currentQuestion: firstQuestion,
      answers: [],
      votes: [],
      eliminatedPlayerId: null,
      winner: null,
      phaseStartTime: Date.now(),
      answerDeadline: Date.now() + 60000, // 60 seconds to answer
    })
  },

  nextQuestion: () => {
    const question = getRandomQuestion()
    const state = get()
    
    set({
      currentQuestion: question,
      questionsThisRound: state.questionsThisRound + 1,
      phase: "question",
      phaseStartTime: Date.now(),
      answerDeadline: Date.now() + 60000,
    })
  },

  submitAnswer: (playerId: string, answer: string) => {
    const state = get()
    if (!state.currentQuestion) return
    
    // Check if player already answered this question
    const alreadyAnswered = state.answers.some(
      a => a.playerId === playerId && a.questionId === state.currentQuestion?.id
    )
    if (alreadyAnswered) return

    const newAnswer: Answer = {
      playerId,
      questionId: state.currentQuestion.id,
      answer,
      roundNumber: state.roundNumber,
    }

    const newAnswers = [...state.answers, newAnswer]
    
    // Check if all non-eliminated players have answered
    const activePlayers = state.players.filter(p => !p.isEliminated)
    const answersThisQuestion = newAnswers.filter(
      a => a.questionId === state.currentQuestion?.id
    )

    set({ answers: newAnswers })

    // All players answered - check if we need another question or move to voting
    if (answersThisQuestion.length >= activePlayers.length) {
      if (state.questionsThisRound < QUESTIONS_PER_ROUND) {
        // More questions needed
        setTimeout(() => get().nextQuestion(), 2000)
      } else {
        // Move to voting
        setTimeout(() => get().proceedToVoting(), 2000)
      }
    }
  },

  submitVote: (voterId: string, targetId: string) => {
    const state = get()
    
    // Check if voter already voted this round
    const alreadyVoted = state.votes.some(
      v => v.voterId === voterId && v.roundNumber === state.roundNumber
    )
    if (alreadyVoted) return

    const vote: Vote = {
      voterId,
      targetId,
      roundNumber: state.roundNumber,
    }

    const newVotes = [...state.votes, vote]
    set({ votes: newVotes })

    // Check if all non-eliminated human players have voted
    const activePlayers = state.players.filter(p => !p.isEliminated && !p.isAI)
    const votesThisRound = newVotes.filter(v => v.roundNumber === state.roundNumber)

    if (votesThisRound.length >= activePlayers.length) {
      get().tallyVotes()
    }
  },

  setPhase: (phase: GamePhase) => {
    set({ phase, phaseStartTime: Date.now() })
  },

  proceedToVoting: () => {
    set({
      phase: "voting",
      phaseStartTime: Date.now(),
    })
  },

  tallyVotes: () => {
    const state = get()
    const votesThisRound = state.votes.filter(v => v.roundNumber === state.roundNumber)
    
    // Count votes per player
    const voteCounts: Record<string, number> = {}
    for (const vote of votesThisRound) {
      voteCounts[vote.targetId] = (voteCounts[vote.targetId] || 0) + 1
    }

    // Find player with most votes
    let maxVotes = 0
    let eliminatedId: string | null = null
    const tiedPlayers: string[] = []

    for (const [playerId, count] of Object.entries(voteCounts)) {
      if (count > maxVotes) {
        maxVotes = count
        eliminatedId = playerId
        tiedPlayers.length = 0
        tiedPlayers.push(playerId)
      } else if (count === maxVotes) {
        tiedPlayers.push(playerId)
      }
    }

    // Handle tie - random selection
    if (tiedPlayers.length > 1) {
      eliminatedId = tiedPlayers[Math.floor(Math.random() * tiedPlayers.length)]
    }

    if (eliminatedId) {
      // Mark player as eliminated
      const updatedPlayers = state.players.map(p =>
        p.id === eliminatedId ? { ...p, isEliminated: true } : p
      )

      set({
        players: updatedPlayers,
        eliminatedPlayerId: eliminatedId,
        phase: "reveal",
        phaseStartTime: Date.now(),
      })

      // Check win condition after a delay
      setTimeout(() => get().checkWinCondition(), 3000)
    }
  },

  checkWinCondition: () => {
    const state = get()
    const aiPlayer = state.players.find(p => p.isAI)
    const activeHumans = state.players.filter(p => !p.isAI && !p.isEliminated)

    if (aiPlayer?.isEliminated) {
      // Humans win!
      set({ phase: "game-over", winner: "humans" })
    } else if (activeHumans.length <= 1) {
      // AI wins - only 1 or fewer humans left
      set({ phase: "game-over", winner: "ai" })
    } else {
      // Game continues - next round
      get().nextRound()
    }
  },

  nextRound: () => {
    const state = get()
    const nextQuestion = getRandomQuestion()

    set({
      roundNumber: state.roundNumber + 1,
      questionsThisRound: 1,
      currentQuestion: nextQuestion,
      eliminatedPlayerId: null,
      phase: "question",
      phaseStartTime: Date.now(),
      answerDeadline: Date.now() + 60000,
    })
  },

  resetGame: () => {
    resetQuestions()
    set({
      ...initialState,
      roomId: get().roomId, // Keep room ID
    })
  },

  syncState: (newState: Partial<GameStore>) => {
    set(newState)
  },
}))

// Selectors
export const selectActivePlayers = (state: GameStore) => 
  state.players.filter(p => !p.isEliminated)

export const selectCurrentAnswers = (state: GameStore) =>
  state.answers.filter(a => a.questionId === state.currentQuestion?.id)

export const selectCurrentVotes = (state: GameStore) =>
  state.votes.filter(v => v.roundNumber === state.roundNumber)

export const selectAIPlayer = (state: GameStore) =>
  state.players.find(p => p.isAI)

export const selectPlayerById = (state: GameStore, playerId: string) =>
  state.players.find(p => p.id === playerId)
