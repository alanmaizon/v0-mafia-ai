"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { getRandomQuestion } from "@/lib/game/questions"
import type { AvatarType } from "@/components/game/avatars"

export type GamePhase = "lobby" | "question" | "voting" | "reveal" | "game-over"

export interface Player {
  id: string
  name: string
  avatar: AvatarType
  is_ai: boolean
  is_host: boolean
  is_eliminated: boolean
}

export interface Answer {
  player_id: string
  question_number: number
  answer: string
}

export interface Vote {
  voter_id: string
  voted_for_id: string
  round: number
}

export interface GameRoom {
  id: string
  code: string
  phase: GamePhase
  current_question: string | null
  question_number: number
  round: number
  winner: string | null
  created_at: string
}

const AVATARS: AvatarType[] = ["fox", "bear", "owl", "rabbit", "wolf", "deer"]

export function useMultiplayerGame(roomCode: string | null) {
  const supabase = createClient()
  const [room, setRoom] = useState<GameRoom | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [answers, setAnswers] = useState<Answer[]>([])
  const [votes, setVotes] = useState<Vote[]>([])
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)

  // Generate a unique player ID for this browser session
  useEffect(() => {
    let playerId = localStorage.getItem("mafia-player-id")
    if (!playerId) {
      playerId = crypto.randomUUID()
      localStorage.setItem("mafia-player-id", playerId)
    }
    setCurrentPlayerId(playerId)
  }, [])

  // Fetch initial room data
  const fetchRoom = useCallback(async () => {
    if (!roomCode) return

    const { data: roomData, error: roomError } = await supabase
      .from("game_rooms")
      .select("*")
      .eq("code", roomCode)
      .single()

    if (roomError) {
      setError("Room not found")
      setIsLoading(false)
      return
    }

    setRoom(roomData)

    // Fetch players
    const { data: playersData } = await supabase
      .from("game_players")
      .select("*")
      .eq("room_id", roomData.id)
      .order("created_at", { ascending: true })

    setPlayers(playersData || [])

    // Fetch answers for current round
    const { data: answersData } = await supabase
      .from("game_answers")
      .select("*")
      .eq("room_id", roomData.id)
      .eq("round", roomData.round)

    setAnswers(answersData || [])

    // Fetch votes for current round
    const { data: votesData } = await supabase
      .from("game_votes")
      .select("*")
      .eq("room_id", roomData.id)
      .eq("round", roomData.round)

    setVotes(votesData || [])
    setIsLoading(false)
  }, [roomCode, supabase])

  // Subscribe to real-time updates
  useEffect(() => {
    if (!roomCode || !room) return

    const channel = supabase
      .channel(`room:${room.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_rooms", filter: `id=eq.${room.id}` },
        async (payload) => {
          if (payload.new) {
            const newRoom = payload.new as GameRoom
            const oldRoom = room
            setRoom(newRoom)
            
            // If round changed, refetch answers and votes for new round
            if (newRoom.round !== oldRoom?.round) {
              const { data: answersData } = await supabase
                .from("game_answers")
                .select("*")
                .eq("room_id", newRoom.id)
                .eq("round", newRoom.round)
              setAnswers(answersData || [])
              
              const { data: votesData } = await supabase
                .from("game_votes")
                .select("*")
                .eq("room_id", newRoom.id)
                .eq("round", newRoom.round)
              setVotes(votesData || [])
            }
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_players", filter: `room_id=eq.${room.id}` },
        async () => {
          // Refetch all players on any change
          const { data } = await supabase
            .from("game_players")
            .select("*")
            .eq("room_id", room.id)
            .order("created_at", { ascending: true })
          setPlayers(data || [])
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_answers", filter: `room_id=eq.${room.id}` },
        async () => {
          const { data } = await supabase
            .from("game_answers")
            .select("*")
            .eq("room_id", room.id)
            .eq("round", room.round)
          setAnswers(data || [])
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_votes", filter: `room_id=eq.${room.id}` },
        async () => {
          const { data } = await supabase
            .from("game_votes")
            .select("*")
            .eq("room_id", room.id)
            .eq("round", room.round)
          setVotes(data || [])
        }
      )
      .subscribe()

    channelRef.current = channel

    return () => {
      channel.unsubscribe()
    }
  }, [roomCode, room, supabase])

  // Initial fetch
  useEffect(() => {
    fetchRoom()
  }, [fetchRoom])

  // Create a new room
  const createRoom = useCallback(async (playerName: string): Promise<string | null> => {
    if (!currentPlayerId) return null

    const code = Math.random().toString(36).substring(2, 8).toUpperCase()
    const usedAvatars: AvatarType[] = []
    const avatar = AVATARS.find((a) => !usedAvatars.includes(a)) || "fox"

    // Create room
    const { data: roomData, error: roomError } = await supabase
      .from("game_rooms")
      .insert({ code, phase: "lobby" })
      .select()
      .single()

    if (roomError || !roomData) {
      setError("Failed to create room")
      return null
    }

    // Add host player
    const { error: playerError } = await supabase.from("game_players").insert({
      room_id: roomData.id,
      id: currentPlayerId,
      name: playerName,
      avatar,
      is_host: true,
      is_ai: false,
      is_eliminated: false,
    })

    if (playerError) {
      setError("Failed to join room")
      return null
    }

    return code
  }, [currentPlayerId, supabase])

  // Join an existing room
  const joinRoom = useCallback(async (playerName: string): Promise<boolean> => {
    if (!currentPlayerId || !room) {
      return false
    }

    // Check if already in room
    const existingPlayer = players.find((p) => p.id === currentPlayerId)
    if (existingPlayer) return true

    // Check room is in lobby
    if (room.phase !== "lobby") {
      setError("Game already in progress")
      return false
    }

    // Check max players (5 humans + 1 AI = 6)
    if (players.length >= 5) {
      setError("Room is full")
      return false
    }

    const usedAvatars = players.map((p) => p.avatar)
    const avatar = AVATARS.find((a) => !usedAvatars.includes(a)) || "fox"

    // Use upsert to handle case where player ID already exists (from previous session)
    const { error: playerError } = await supabase.from("game_players").upsert({
      room_id: room.id,
      id: currentPlayerId,
      name: playerName,
      avatar,
      is_host: false,
      is_ai: false,
      is_eliminated: false,
    }, { onConflict: "id" })

    if (playerError) {
      setError("Failed to join room")
      return false
    }

    return true
  }, [currentPlayerId, room, players, supabase])

  // Start the game (host only)
  const startGame = useCallback(async () => {
    if (!room || !currentPlayerId) return

    const currentPlayer = players.find((p) => p.id === currentPlayerId)
    if (!currentPlayer?.is_host) return

    if (players.length < 2) {
      setError("Need at least 2 players")
      return
    }

    // Add AI player
    const usedAvatars = players.map((p) => p.avatar)
    const aiAvatar = AVATARS.find((a) => !usedAvatars.includes(a)) || "wolf"
    const aiNames = ["Alex", "Jordan", "Sam", "Riley", "Casey", "Morgan"]
    const aiName = aiNames[Math.floor(Math.random() * aiNames.length)]

    await supabase.from("game_players").insert({
      room_id: room.id,
      id: crypto.randomUUID(),
      name: aiName,
      avatar: aiAvatar,
      is_host: false,
      is_ai: true,
      is_eliminated: false,
    })

    // Start first question
    const question = getRandomQuestion()
    await supabase
      .from("game_rooms")
      .update({
        phase: "question",
        current_question: question.text,
        question_number: 1,
        round: 1,
      })
      .eq("id", room.id)
  }, [room, currentPlayerId, players, supabase])

  // Submit an answer
  const submitAnswer = useCallback(async (answer: string) => {
    if (!room || !currentPlayerId) return

    await supabase.from("game_answers").insert({
      room_id: room.id,
      player_id: currentPlayerId,
      round: room.round,
      question_number: room.question_number,
      answer,
    })

    // Check if all non-eliminated HUMAN players have answered
    const activeHumans = players.filter((p) => !p.is_eliminated && !p.is_ai)
    const aiPlayer = players.find((p) => p.is_ai && !p.is_eliminated)
    const currentAnswers = answers.filter(
      (a) => a.question_number === room.question_number
    )
    const humanAnswers = currentAnswers.filter(
      (a) => !players.find((p) => p.id === a.player_id)?.is_ai
    )

    // +1 for the answer we just submitted
    if (humanAnswers.length + 1 >= activeHumans.length) {
      // All humans have answered, now generate AI answer
      if (aiPlayer) {
        // Get all human answers for context (including the one just submitted)
        const otherAnswers = [...currentAnswers, { player_id: currentPlayerId, answer, question_number: room.question_number }]
          .filter((a) => !players.find((p) => p.id === a.player_id)?.is_ai)
          .map((a) => {
            const player = players.find((p) => p.id === a.player_id)
            return { name: player?.name || "Unknown", answer: a.answer }
          })

        try {
          const response = await fetch("/api/ai-answer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              question: room.current_question,
              otherAnswers,
              playerName: aiPlayer.name,
            }),
          })

          if (response.ok) {
            const { answer: aiAnswer } = await response.json()
            await supabase.from("game_answers").insert({
              room_id: room.id,
              player_id: aiPlayer.id,
              round: room.round,
              question_number: room.question_number,
              answer: aiAnswer,
            })
          } else {
            throw new Error("AI response not ok")
          }
        } catch (err) {
          // AI failed, use fallback
          const fallbacks = ["hmm good question", "honestly not sure", "tough one lol", "same tbh"]
          await supabase.from("game_answers").insert({
            room_id: room.id,
            player_id: aiPlayer.id,
            round: room.round,
            question_number: room.question_number,
            answer: fallbacks[Math.floor(Math.random() * fallbacks.length)],
          })
        }
      }

      // Wait 5 seconds to show all answers before moving to next phase
      setTimeout(async () => {
        if (room.question_number < 2) {
          const nextQuestion = getRandomQuestion()
          await supabase
            .from("game_rooms")
            .update({
              current_question: nextQuestion.text,
              question_number: room.question_number + 1,
            })
            .eq("id", room.id)
        } else {
          await supabase
            .from("game_rooms")
            .update({ phase: "voting" })
            .eq("id", room.id)
        }
      }, 10000) // 10 second delay to read all answers
    }
  }, [room, currentPlayerId, players, answers, supabase])

  // Cast a vote
  const castVote = useCallback(async (votedForId: string) => {
    if (!room || !currentPlayerId) return

    await supabase.from("game_votes").insert({
      room_id: room.id,
      voter_id: currentPlayerId,
      voted_for_id: votedForId,
      round: room.round,
    })

    // Check if all non-eliminated human players have voted
    const activeHumans = players.filter((p) => !p.is_eliminated && !p.is_ai)
    const currentVotes = votes.filter((v) => v.round === room.round)

    if (currentVotes.length + 1 >= activeHumans.length) {
      // Tally votes
      const allVotes = [...currentVotes, { voter_id: currentPlayerId, voted_for_id: votedForId, round: room.round }]
      const voteCounts: Record<string, number> = {}
      
      for (const vote of allVotes) {
        voteCounts[vote.voted_for_id] = (voteCounts[vote.voted_for_id] || 0) + 1
      }

      // Find player with most votes
      let maxVotes = 0
      let eliminatedId = ""
      for (const [playerId, count] of Object.entries(voteCounts)) {
        if (count > maxVotes) {
          maxVotes = count
          eliminatedId = playerId
        }
      }

      // Eliminate the player
      await supabase
        .from("game_players")
        .update({ is_eliminated: true })
        .eq("id", eliminatedId)

      // Check win conditions
      const eliminatedPlayer = players.find((p) => p.id === eliminatedId)
      const remainingHumans = players.filter(
        (p) => !p.is_eliminated && !p.is_ai && p.id !== eliminatedId
      ).length
      const aiEliminated = eliminatedPlayer?.is_ai

      if (aiEliminated) {
        // Humans win!
        await supabase
          .from("game_rooms")
          .update({ phase: "game-over", winner: "humans" })
          .eq("id", room.id)
      } else if (remainingHumans <= 1) {
        // AI wins!
        await supabase
          .from("game_rooms")
          .update({ phase: "game-over", winner: "ai" })
          .eq("id", room.id)
      } else {
        // Next round
        await supabase
          .from("game_rooms")
          .update({
            phase: "reveal",
          })
          .eq("id", room.id)
      }
    }
  }, [room, currentPlayerId, players, votes, supabase])

  // Continue to next round after reveal
  const continueGame = useCallback(async () => {
    if (!room) return

    // Clear local state for new round
    setAnswers([])
    setVotes([])

    const question = getRandomQuestion()
    await supabase
      .from("game_rooms")
      .update({
        phase: "question",
        current_question: question.text,
        question_number: 1,
        round: room.round + 1,
      })
      .eq("id", room.id)
  }, [room, supabase])

  // Reset game
  const resetGame = useCallback(async () => {
    if (!room) return

    // Clear local state immediately
    setAnswers([])
    setVotes([])

    // Delete all answers and votes
    await supabase.from("game_answers").delete().eq("room_id", room.id)
    await supabase.from("game_votes").delete().eq("room_id", room.id)

    // Remove AI player and reset eliminated status
    await supabase.from("game_players").delete().eq("room_id", room.id).eq("is_ai", true)
    await supabase
      .from("game_players")
      .update({ is_eliminated: false })
      .eq("room_id", room.id)

    // Reset room
    await supabase
      .from("game_rooms")
      .update({
        phase: "lobby",
        current_question: null,
        question_number: 0,
        round: 1,
        winner: null,
      })
      .eq("id", room.id)
  }, [room, supabase])

  const currentPlayer = players.find((p) => p.id === currentPlayerId)
  const isHost = currentPlayer?.is_host || false

  return {
    room,
    players,
    answers,
    votes,
    currentPlayerId,
    currentPlayer,
    isHost,
    isLoading,
    error,
    createRoom,
    joinRoom,
    startGame,
    submitAnswer,
    castVote,
    continueGame,
    resetGame,
  }
}
