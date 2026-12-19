"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Room } from "@colyseus/sdk";
import type { BotDifficulty, PlayMode } from "@playverse/shared-types";
import { getGameById } from "@playverse/game-registry";
import { GameModeSelector } from "@/components/play/GameModeSelector";
import { SoloGameShell } from "@/components/play/SoloGameShell";
import { SmartMatchmaking } from "@/components/play/SmartMatchmaking";
import { MultiplayerLobby } from "@/components/play/MultiplayerLobby";
import { GameShell, type SyncedRoomSnapshot } from "@/components/play/GameShell";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Gamepad2 } from "lucide-react";

// Multiplayer renderers
const TicTacToeGame = dynamic(() => import("@/games/TicTacToeGame"), { ssr: false });
const ConnectFourGame = dynamic(() => import("@/games/ConnectFourGame"), { ssr: false });
const Chess3DGame = dynamic(() => import("@/games/Chess3DGame"), { ssr: false });
const SnakeArenaGame = dynamic(() => import("@/games/SnakeArenaGame"), { ssr: false });
const SpaceShooterGame = dynamic(() => import("@/games/SpaceShooterGame"), { ssr: false });

// Solo / AI / 3D / Sim renderers
const TicTacToeSoloGame = dynamic(() => import("@/games/TicTacToeSoloGame"), { ssr: false });
const ConnectFourSoloGame = dynamic(() => import("@/games/ConnectFourSoloGame"), { ssr: false });
const SnakeSoloOrBotGame = dynamic(() => import("@/games/SnakeSoloOrBotGame"), { ssr: false });
const SpaceShooterSoloGame = dynamic(() => import("@/games/SpaceShooterSoloGame"), { ssr: false });
const SudokuGame = dynamic(() => import("@/games/SudokuGame"), { ssr: false });
const MinesweeperGame = dynamic(() => import("@/games/MinesweeperGame"), { ssr: false });
const SolitaireGame = dynamic(() => import("@/games/SolitaireGame"), { ssr: false });
const MemoryMatchGame = dynamic(() => import("@/games/MemoryMatchGame"), { ssr: false });
const SkyGlideGame = dynamic(() => import("@/games/SkyGlideGame"), { ssr: false });
const ThreeRunnerGame = dynamic(() => import("@/games/ThreeRunnerGame"), { ssr: false });
const ThreeDrivingGame = dynamic(() => import("@/games/ThreeDrivingGame"), { ssr: false });
const ThreeBallRollGame = dynamic(() => import("@/games/ThreeBallRollGame"), { ssr: false });
const JungleEscapeGame = dynamic(() => import("@/games/JungleEscapeGame"), { ssr: false });
const HorizonDriveGame = dynamic(() => import("@/games/HorizonDriveGame"), { ssr: false });
const ParkingMasterGame = dynamic(() => import("@/games/ParkingMasterGame"), { ssr: false });
const CityBuilderGame = dynamic(() => import("@/games/CityBuilderGame"), { ssr: false });
const FarmingSimGame = dynamic(() => import("@/games/FarmingSimGame"), { ssr: false });

function renderMultiplayerModule(
  gameId: string,
  ctx: { room: Room; snapshot: SyncedRoomSnapshot; mySessionId: string }
) {
  switch (gameId) {
    case "tic-tac-toe":
      return <TicTacToeGame {...ctx} />;
    case "connect-four":
      return <ConnectFourGame {...ctx} />;
    case "chess":
      return <Chess3DGame {...ctx} />;
    case "snake-arena":
      return <SnakeArenaGame {...ctx} />;
    case "space-shooter":
      return <SpaceShooterGame {...ctx} />;
    default:
      return <div className="text-sm text-slate-400">Multiplayer module not found.</div>;
  }
}

function renderSoloOrAiModule(
  gameId: string,
  mode: PlayMode,
  ctx: {
    paused: boolean;
    difficulty: BotDifficulty;
    restartKey: number;
    soundVol: number;
    graphicsQuality: "low" | "medium" | "high" | "ultra";
    initialLevel?: number;
    reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
  }
) {
  switch (gameId) {
    case "tic-tac-toe":
      return <TicTacToeSoloGame mode={mode} {...ctx} />;
    case "connect-four":
      return <ConnectFourSoloGame mode={mode} {...ctx} />;
    case "chess":
      return <Chess3DGame mode={mode} {...ctx} />;
    case "jungle-escape":
      return <JungleEscapeGame paused={ctx.paused} restartKey={ctx.restartKey} soundVol={ctx.soundVol} graphicsQuality={ctx.graphicsQuality} />;
    case "horizon-drive":
      return <HorizonDriveGame {...ctx} />;
    case "parking-master-3d":
      return <ParkingMasterGame {...ctx} />;
    case "snake-arena":
      return <SnakeSoloOrBotGame mode={mode} {...ctx} />;
    case "space-shooter":
      return <SpaceShooterSoloGame {...ctx} />;
    case "sudoku":
      return <SudokuGame {...ctx} />;
    case "minesweeper":
      return <MinesweeperGame {...ctx} />;
    case "solitaire":
      return <SolitaireGame {...ctx} />;
    case "memory-match":
      return <MemoryMatchGame {...ctx} />;
    case "sky-glide":
      return <SkyGlideGame {...ctx} />;
    case "3d-endless-runner":
      return <ThreeRunnerGame {...ctx} />;
    case "3d-driving-sim":
      return <ThreeDrivingGame {...ctx} />;
    case "3d-ball-roll":
      return <ThreeBallRollGame {...ctx} />;
    case "city-builder":
      return <CityBuilderGame paused={ctx.paused} restartKey={ctx.restartKey} soundVol={ctx.soundVol} />;
    case "farming-sim":
      return <FarmingSimGame restartKey={ctx.restartKey} soundVol={ctx.soundVol} />;
    default:
      return <div className="text-sm text-slate-400">Game module not found.</div>;
  }
}

export default function PlayGamePage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const game = getGameById(params.slug);

  const initialCode = searchParams.get("code") ?? "";
  const initialAction = searchParams.get("action") ?? "";
  const initialModeParam = searchParams.get("mode") as PlayMode | null;
  const initialLevelParam = Number(searchParams.get("level") ?? 1) || 1;

  const [selectedMode, setSelectedMode] = React.useState<PlayMode | null>(() => {
    if (initialCode) return "PRIVATE_ROOM";
    if (initialAction === "private") return "PRIVATE_ROOM";
    if (initialModeParam) return initialModeParam;
    return null;
  });
  const [difficulty, setDifficulty] = React.useState<BotDifficulty>("medium");
  const [activeRoom, setActiveRoom] = React.useState<Room | null>(null);

  if (!game) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={<Gamepad2 className="h-6 w-6" />}
          title="Game not found"
          description="The requested game does not exist or is unpublished."
          action={
            <Link href="/games">
              <Button variant="primary">Browse Games</Button>
            </Link>
          }
        />
      </div>
    );
  }

  // Step 1: Universal Game Mode Selector
  if (!selectedMode) {
    return (
      <GameModeSelector
        game={game}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        onSelectMode={(mode) => setSelectedMode(mode)}
      />
    );
  }

  // Step 2A: Solo / Vs AI / Local Multiplayer
  if (
    selectedMode === "SOLO" ||
    selectedMode === "VS_AI" ||
    selectedMode === "LOCAL_MULTIPLAYER"
  ) {
    return (
      <SoloGameShell
        game={game}
        mode={selectedMode}
        difficulty={difficulty}
        onChangeDifficulty={setDifficulty}
        onExit={() => setSelectedMode(null)}
      >
        {(ctx) => renderSoloOrAiModule(game.id, selectedMode, { ...ctx, initialLevel: initialLevelParam })}
      </SoloGameShell>
    );
  }

  // Step 2B: Online Smart Matchmaking (with consent-based Bot Fallback)
  if (selectedMode === "ONLINE" && !activeRoom) {
    return (
      <SmartMatchmaking
        game={game}
        modeId={game.modes[0]?.id ?? "standard"}
        onMatched={(room) => setActiveRoom(room)}
        onFallbackToBot={() => setSelectedMode("VS_AI")}
        onCancel={() => setSelectedMode(null)}
      />
    );
  }

  // Step 2C: Private Room Lobby
  if (selectedMode === "PRIVATE_ROOM" && !activeRoom) {
    return (
      <MultiplayerLobby
        game={game}
        initialRoomCode={initialCode}
        initialAction="private"
        onJoined={(room) => setActiveRoom(room)}
      />
    );
  }

  // Step 3: Active Multiplayer GameShell
  return (
    <GameShell
      game={game}
      room={activeRoom!}
      onExit={() => {
        setActiveRoom(null);
        setSelectedMode(null);
      }}
    >
      {(ctx) => renderMultiplayerModule(game.id, ctx)}
    </GameShell>
  );
}
