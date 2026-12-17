-- Seed PLAYVERSE games into public.games
insert into public.games (id, slug, title, description, instructions, controls, thumbnail_url, category, engine, min_players, max_players, is_multiplayer, is_featured, is_published)
values
  ('tic-tac-toe', 'tic-tac-toe', 'Tic Tac Toe', 'Classic 3x3 tactical duel with instant matchmaking.', 'Align three marks in a row.', 'Click or tap a cell.', '/images/games/tic-tac-toe.svg', 'Board Games', 'react', 2, 2, true, true, true),
  ('connect-four', 'connect-four', 'Connect Four', 'Drop discs, control the center, connect four to win.', 'Connect four discs horizontally, vertically, or diagonally.', 'Click a column or press 1-7.', '/images/games/connect-four.svg', 'Board Games', 'react', 2, 2, true, true, true),
  ('chess', 'chess', 'Grandmaster Chess', 'Full server-validated chess with Blitz & Untimed modes.', 'Checkmate the opponent king.', 'Click piece and target square.', '/images/games/chess.svg', 'Strategy', 'react', 2, 2, true, true, true),
  ('snake-arena', 'snake-arena', 'Snake Arena', 'Real-time multiplayer neon serpent survival.', 'Collect orbs and survive.', 'WASD or Arrow keys.', '/images/games/snake-arena.svg', 'Arcade', 'phaser', 2, 6, true, true, true),
  ('space-shooter', 'space-shooter', 'Nova Strikers', '2D multiplayer starfighter dogfights in deep space.', 'Score the most eliminations before time expires.', 'WASD to fly, Space/Click to shoot.', '/images/games/space-shooter.svg', 'Action', 'phaser', 2, 4, true, false, true)
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  is_published = excluded.is_published;
