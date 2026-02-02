-- Add RLS policies for public access (no auth required for this game)

-- game_rooms policies
CREATE POLICY "Allow public read on game_rooms" ON game_rooms
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on game_rooms" ON game_rooms
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on game_rooms" ON game_rooms
  FOR UPDATE USING (true);

-- game_players policies
CREATE POLICY "Allow public read on game_players" ON game_players
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on game_players" ON game_players
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on game_players" ON game_players
  FOR UPDATE USING (true);

CREATE POLICY "Allow public delete on game_players" ON game_players
  FOR DELETE USING (true);

-- game_answers policies
CREATE POLICY "Allow public read on game_answers" ON game_answers
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on game_answers" ON game_answers
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public delete on game_answers" ON game_answers
  FOR DELETE USING (true);

-- game_votes policies
CREATE POLICY "Allow public read on game_votes" ON game_votes
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert on game_votes" ON game_votes
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public delete on game_votes" ON game_votes
  FOR DELETE USING (true);
