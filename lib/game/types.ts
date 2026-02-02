import type { AvatarType } from "@/components/game/avatars"

export type GamePhase = 
  | "lobby"      // Players joining
  | "question"   // Question being asked, players answering
  | "voting"     // Players voting on who is AI
  | "reveal"     // Revealing if vote was correct
  | "game-over"  // Game ended

export interface Player {
  id: string
  name: string
  avatar: AvatarType
  isAI: boolean
  isEliminated: boolean
  isHost?: boolean
}

export interface Answer {
  playerId: string
  questionId: string
  answer: string
  roundNumber: number
}

export interface Vote {
  voterId: string
  targetId: string
  roundNumber: number
}

export interface Question {
  id: string
  text: string
  category: string
}

export interface GameState {
  // Room info
  roomId: string
  hostId: string | null
  
  // Game phase
  phase: GamePhase
  roundNumber: number
  questionsThisRound: number
  
  // Players
  players: Player[]
  currentPlayerId: string | null // For pass-and-play or current turn
  
  // Questions & Answers
  currentQuestion: Question | null
  answers: Answer[]
  
  // Voting
  votes: Vote[]
  eliminatedPlayerId: string | null
  
  // Win condition
  winner: "humans" | "ai" | null
  
  // Timestamps
  phaseStartTime: number | null
  answerDeadline: number | null
}

export interface GameActions {
  // Room management
  createRoom: (hostName: string, hostAvatar: AvatarType) => void
  joinRoom: (roomId: string, name: string, avatar: AvatarType) => void
  leaveRoom: (playerId: string) => void
  
  // Game flow
  startGame: () => void
  nextQuestion: () => void
  submitAnswer: (playerId: string, answer: string) => void
  submitVote: (voterId: string, targetId: string) => void
  
  // Phase transitions
  setPhase: (phase: GamePhase) => void
  proceedToVoting: () => void
  tallyVotes: () => void
  checkWinCondition: () => void
  nextRound: () => void
  resetGame: () => void
  
  // Sync (for multiplayer)
  syncState: (state: Partial<GameState>) => void
}

export type GameStore = GameState & GameActions

// PartyKit message types
export type PartyMessage = 
  | { type: "join"; payload: { name: string; avatar: AvatarType } }
  | { type: "leave"; payload: { playerId: string } }
  | { type: "start-game" }
  | { type: "submit-answer"; payload: { playerId: string; answer: string } }
  | { type: "submit-vote"; payload: { voterId: string; targetId: string } }
  | { type: "sync"; payload: Partial<GameState> }
  | { type: "ai-answer"; payload: { answer: string } }

export type PartyBroadcast = 
  | { type: "state-update"; payload: GameState }
  | { type: "player-joined"; payload: Player }
  | { type: "player-left"; payload: { playerId: string } }
  | { type: "game-started" }
  | { type: "new-question"; payload: Question }
  | { type: "answer-submitted"; payload: Answer }
  | { type: "vote-submitted"; payload: Vote }
  | { type: "phase-changed"; payload: { phase: GamePhase } }
  | { type: "player-eliminated"; payload: { playerId: string; wasAI: boolean } }
  | { type: "game-over"; payload: { winner: "humans" | "ai" } }
