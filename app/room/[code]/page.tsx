import { MultiplayerGame } from "@/components/game/multiplayer-game"

interface RoomPageProps {
  params: Promise<{ code: string }>
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { code } = await params
  return <MultiplayerGame roomCode={code.toUpperCase()} />
}
