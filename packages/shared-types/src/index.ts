export type GameCategory =
  | "Arcade"
  | "Action"
  | "Puzzle"
  | "Strategy"
  | "Racing"
  | "Board Games"
  | "Multiplayer"
  | "Casual"
  | "Sports"
  | "3D Games"
  | "Simulation";

export type GameEngine =
  | "PHASER"
  | "THREE_JS"
  | "REACT_THREE_FIBER"
  | "CUSTOM_CANVAS"
  | "DOM_GAME";

export type GameType =
  | "ARCADE"
  | "PUZZLE"
  | "BOARD"
  | "RACING"
  | "SIMULATION"
  | "STRATEGY"
  | "SPORTS"
  | "ACTION"
  | "EXPLORATION";

export type PlayMode =
  | "SOLO"
  | "VS_AI"
  | "ONLINE"
  | "PRIVATE_ROOM"
  | "LOCAL_MULTIPLAYER";

export type BotDifficulty = "easy" | "medium" | "hard" | "expert";

export interface GameMode {
  id: string;
  label: string;
  description: string;
  timeControlSeconds?: number;
}

export interface GameConfig {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  instructions: string[];
  controls: { key: string; action: string }[];
  thumbnailUrl: string;
  accentColor: string;
  category: GameCategory;
  tags: string[];
  engine: GameEngine;
  gameType: GameType;
  supportedModes: PlayMode[];
  supportsSolo: boolean;
  supportsAI: boolean;
  supportsMultiplayer: boolean;
  difficulty: "Casual" | "Medium" | "Hard" | "Competitive";
  estimatedPlayTime: string;
  roomType: string;
  minPlayers: number;
  maxPlayers: number;
  isMultiplayer: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isTrending: boolean;
  isPublished: boolean;
  modes: GameMode[];
  createdAt: string;
}

export type RoomPhase = "waiting" | "playing" | "finished";

export interface RoomPlayerInfo {
  sessionId: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  isGuest: boolean;
  isHost: boolean;
  isReady: boolean;
  connected: boolean;
  score: number;
  slot: number;
}

export interface RoomChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface MatchPlayerResult {
  userId: string | null;
  guestName?: string;
  username: string;
  score: number;
  result: "win" | "loss" | "draw" | "abandoned";
  rank: number;
}

export interface MatchCompletionPayload {
  gameId: string;
  roomId: string;
  roomCode?: string;
  mode: string;
  winnerId?: string | null;
  startedAt: string;
  completedAt: string;
  players: MatchPlayerResult[];
}

export interface UserProfile {
  id: string;
  username: string;
  avatar_url: string | null;
  role: "player" | "moderator" | "admin";
  is_banned: boolean;
  created_at: string;
}

export interface LeaderboardEntry {
  id: string;
  game_id: string;
  user_id: string;
  username: string;
  avatar_url: string | null;
  rating: number;
  score: number;
  wins: number;
  losses: number;
  draws: number;
  updated_at: string;
}

export interface FriendshipRecord {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "rejected" | "blocked";
  created_at: string;
  friend?: UserProfile;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  type: "friend_request" | "game_invite" | "match_result" | "system";
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface ReportRecord {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reason: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  created_at: string;
}
