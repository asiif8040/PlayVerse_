import { Schema, type, MapSchema, ArraySchema } from "@colyseus/schema";

export class PlayerSchema extends Schema {
  @type("string") sessionId: string = "";
  @type("string") userId: string = "";
  @type("string") username: string = "";
  @type("string") avatarUrl: string = "";
  @type("boolean") isGuest: boolean = true;
  @type("boolean") isHost: boolean = false;
  @type("boolean") isReady: boolean = false;
  @type("boolean") connected: boolean = true;
  @type("number") score: number = 0;
  @type("number") slot: number = 0;
}

export class ChatMessageSchema extends Schema {
  @type("string") id: string = "";
  @type("string") senderId: string = "";
  @type("string") senderName: string = "";
  @type("string") text: string = "";
  @type("number") timestamp: number = 0;
  @type("boolean") isSystem: boolean = false;
}

export class BaseRoomState extends Schema {
  @type("string") gameId: string = "";
  @type("string") roomCode: string = "";
  @type("string") phase: string = "waiting"; // "waiting" | "playing" | "finished"
  @type("string") mode: string = "standard";
  @type("boolean") isPrivate: boolean = false;
  @type("boolean") hasPassword: boolean = false;
  @type("string") hostSessionId: string = "";
  @type("string") currentTurnSessionId: string = "";
  @type("string") winnerSessionId: string = "";
  @type("string") winReason: string = "";
  @type("number") turnTimeRemaining: number = 0;
  @type({ map: PlayerSchema }) players = new MapSchema<PlayerSchema>();
  @type([ChatMessageSchema]) chat = new ArraySchema<ChatMessageSchema>();
}
