-- Game Rooms table
CREATE TABLE IF NOT EXISTS game_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  phase TEXT NOT NULL DEFAULT 'lobby' CHECK (phase IN ('lobby', 'question', 'voting', 'reveal', 'game-over')),
  current_question TEXT,
  question_number INT DEFAULT 0,
  round INT DEFAULT 1,
  winner TEXT CHECK (winner IN ('humans', 'ai', NULL)),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Players table
CREATE TABLE IF NOT EXISTS game_players (
  id TEXT PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES game_rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL,
  is_ai BOOLEAN DEFAULT FALSE,
  is_host BOOLEAN DEFAULT FALSE,
  is_eliminated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Answers table
CREATE TABLE IF NOT EXISTS game_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES game_rooms(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL,
  round INT NOT NULL,
  question_number INT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, player_id, round, question_number)
);

-- Votes table
CREATE TABLE IF NOT EXISTS game_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES game_rooms(id) ON DELETE CASCADE,
  voter_id TEXT NOT NULL,
  voted_for_id TEXT NOT NULL,
  round INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, voter_id, round)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_players_room ON game_players(room_id);
CREATE INDEX IF NOT EXISTS idx_answers_room ON game_answers(room_id);
CREATE INDEX IF NOT EXISTS idx_votes_room ON game_votes(room_id);
CREATE INDEX IF NOT EXISTS idx_rooms_code ON game_rooms(code);

-- Enable Row Level Security (allow all for game - no auth required)
ALTER TABLE game_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_votes ENABLE ROW LEVEL SECURITY;

-- Policies for public access (no auth needed for party game)
CREATE POLICY "Allow all access to game_rooms" ON game_rooms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to game_players" ON game_players FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to game_answers" ON game_answers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to game_votes" ON game_votes FOR ALL USING (true) WITH CHECK (true);

-- Enable Realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE game_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE game_players;
ALTER PUBLICATION supabase_realtime ADD TABLE game_answers;
ALTER PUBLICATION supabase_realtime ADD TABLE game_votes;
