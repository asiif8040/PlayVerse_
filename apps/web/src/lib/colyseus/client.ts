"use client";

import { Client, type Room } from "@colyseus/sdk";
import { normalizeRoomCode } from "@playverse/game-utils";

export function getColyseusWsUrl(): string {
  return process.env.NEXT_PUBLIC_COLYSEUS_URL || "ws://localhost:2567";
}

export function getColyseusHttpUrl(): string {
  return process.env.NEXT_PUBLIC_COLYSEUS_HTTP_URL || "http://localhost:2567";
}

let clientInstance: Client | null = null;

export function getColyseusClient(): Client {
  if (!clientInstance) {
    clientInstance = new Client(getColyseusWsUrl());
  }
  return clientInstance;
}

export interface JoinRoomPayload {
  accessToken?: string | null;
  username: string;
  mode: string;
  isPrivate?: boolean;
  password?: string;
}

export async function joinPublicMatch(
  roomType: string,
  payload: JoinRoomPayload
): Promise<Room> {
  const client = getColyseusClient();
  return client.joinOrCreate(roomType, {
    accessToken: payload.accessToken ?? undefined,
    username: payload.username,
    mode: payload.mode,
    isPrivate: false,
  });
}

export async function createPrivateMatch(
  roomType: string,
  payload: JoinRoomPayload
): Promise<Room> {
  const client = getColyseusClient();
  return client.create(roomType, {
    accessToken: payload.accessToken ?? undefined,
    username: payload.username,
    mode: payload.mode,
    isPrivate: true,
    password: payload.password || "",
  });
}

export async function joinByRoomCode(
  code: string,
  payload: Omit<JoinRoomPayload, "mode" | "isPrivate">
): Promise<Room> {
  const normalized = normalizeRoomCode(code);
  if (!normalized) {
    throw new Error("Please enter a valid room code.");
  }

  const res = await fetch(`${getColyseusHttpUrl()}/api/rooms/by-code/${normalized}`);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Room not found or already closed.");
  }

  const roomInfo = (await res.json()) as { roomId: string };
  const client = getColyseusClient();
  return client.joinById(roomInfo.roomId, {
    accessToken: payload.accessToken ?? undefined,
    username: payload.username,
    password: payload.password || "",
  });
}
