"use client";

import * as React from "react";
import * as THREE from "three";
import { Chess, type Square } from "chess.js";
import type { Room } from "@colyseus/sdk";
import type { BotDifficulty, PlayMode } from "@playverse/shared-types";
import { pickChessBotMove } from "@playverse/game-core";
import { RotateCw, ZoomIn, ZoomOut, Palette, Undo2, Lightbulb, Puzzle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useProgressionStore, type ChessPrefs } from "@/stores/useProgressionStore";
import type { SyncedRoomSnapshot } from "@/components/play/GameShell";
import { sfx } from "@/lib/audio/sfx";

const BOARD_THEMES: Record<
  ChessPrefs["boardTheme"],
  { label: string; light: number; dark: number; frame: number }
> = {
  classic_wood: { label: "Classic Wood", light: 0xebd3b3, dark: 0x8b5a2b, frame: 0x4a2c11 },
  dark_walnut: { label: "Dark Walnut", light: 0xb68d65, dark: 0x3e2415, frame: 0x1e110a },
  marble: { label: "Royal Marble", light: 0xf1f5f9, dark: 0x475569, frame: 0x1e293b },
  modern_glass: { label: "Modern Glass", light: 0xbae6fd, dark: 0x0284c7, frame: 0x0f172a },
  royal_gold: { label: "Royal Gold", light: 0xfef08a, dark: 0x78350f, frame: 0x451a03 },
  minimalist: { label: "Minimalist", light: 0xe2e8f0, dark: 0x334155, frame: 0x0f172a },
  neon: { label: "Futuristic Neon", light: 0x1e293b, dark: 0x090d16, frame: 0x38bdf8 },
  nature: { label: "Forest Moss", light: 0xd9f99d, dark: 0x166534, frame: 0x052e16 },
};

const PIECE_THEMES: Record<
  ChessPrefs["pieceTheme"],
  { label: string; white: number; black: number; metal: number }
> = {
  staunton: { label: "Classic Staunton", white: 0xf8fafc, black: 0x1e293b, metal: 0.15 },
  luxury_gold: { label: "Luxury Gold", white: 0xfacc15, black: 0x334155, metal: 0.7 },
  marble: { label: "Marble", white: 0xe2e8f0, black: 0x0f172a, metal: 0.3 },
  minimal: { label: "Modern Minimal", white: 0x38bdf8, black: 0x8b5cf6, metal: 0.45 },
  futuristic: { label: "Futuristic", white: 0x22d3ee, black: 0xf43f5e, metal: 0.65 },
};

const PUZZLES = [
  { name: "Back Rank Mate", fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1" },
  { name: "Queen & Bishop Mate", fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4" },
];

function buildChessPieceMesh(
  type: "p" | "r" | "n" | "b" | "q" | "k",
  color: "w" | "b",
  theme: ChessPrefs["pieceTheme"]
): THREE.Group {
  const pt = PIECE_THEMES[theme];
  const mat = new THREE.MeshStandardMaterial({
    color: color === "w" ? pt.white : pt.black,
    metalness: pt.metal,
    roughness: 0.35,
  });

  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 16), mat);
  base.position.y = 0.07;
  g.add(base);

  if (type === "p") {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.42, 14), mat);
    body.position.y = 0.35;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), mat);
    head.position.y = 0.64;
    g.add(body, head);
  } else if (type === "r") {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.62, 14), mat);
    tower.position.y = 0.45;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.16, 8), mat);
    crown.position.y = 0.8;
    g.add(tower, crown);
  } else if (type === "n") {
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.3), mat);
    neck.position.y = 0.42;
    neck.rotation.x = -0.2;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.34), mat);
    snout.position.set(0, 0.68, color === "w" ? -0.1 : 0.1);
    g.add(neck, snout);
  } else if (type === "b") {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.62, 14), mat);
    body.position.y = 0.45;
    const mitre = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 14), mat);
    mitre.position.y = 0.86;
    g.add(body, mitre);
  } else if (type === "q") {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.78, 16), mat);
    body.position.y = 0.52;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), mat);
    crown.position.y = 0.98;
    g.add(body, crown);
  } else {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.88, 16), mat);
    body.position.y = 0.56;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), mat);
    crossV.position.y = 1.12;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.08), mat);
    crossH.position.y = 1.14;
    g.add(body, crossV, crossH);
  }

  return g;
}

interface Chess3DProps {
  mode?: PlayMode;
  difficulty?: BotDifficulty;
  paused?: boolean;
  restartKey?: number;
  soundVol?: number;
  reportGameOver?: (res: { score: number; won: boolean; summary: string }) => void;
  // Optional multiplayer props
  room?: Room;
  snapshot?: SyncedRoomSnapshot;
  mySessionId?: string;
}

export default function Chess3DGame({
  mode = "VS_AI",
  difficulty = "medium",
  paused = false,
  restartKey = 0,
  soundVol = 0.12,
  reportGameOver,
  room,
  snapshot,
  mySessionId,
}: Chess3DProps) {
  const { chessPrefs, updateChessPrefs } = useProgressionStore();
  const [customizeOpen, setCustomizeOpen] = React.useState(false);
  const [puzzleIdx, setPuzzleIdx] = React.useState<number | null>(null);
  const [localFen, setLocalFen] = React.useState(() => new Chess().fen());
  const [selectedSq, setSelectedSq] = React.useState<string | null>(null);
  const [camAngle, setCamAngle] = React.useState(0);
  const [camDist, setCamDist] = React.useState(9.2);

  const chessRef = React.useRef(new Chess());
  const mountRef = React.useRef<HTMLDivElement>(null);
  const reportedRef = React.useRef(false);

  const isMultiplayer = Boolean(room && snapshot);
  const activeFen = isMultiplayer
    ? String(snapshot?.rawState?.fen ?? new Chess().fen())
    : localFen;

  const isWhitePlayer = isMultiplayer
    ? mySessionId === String(snapshot?.rawState?.whiteSessionId ?? "")
    : true;

  React.useEffect(() => {
    if (isMultiplayer) return;
    const startFen = puzzleIdx !== null ? PUZZLES[puzzleIdx].fen : undefined;
    chessRef.current = startFen ? new Chess(startFen) : new Chess();
    setLocalFen(chessRef.current.fen());
    setSelectedSq(null);
    reportedRef.current = false;
  }, [restartKey, puzzleIdx, isMultiplayer]);

  const chess = React.useMemo(() => {
    try {
      return new Chess(activeFen);
    } catch {
      return new Chess();
    }
  }, [activeFen]);

  // AI Bot turn in VS_AI mode
  React.useEffect(() => {
    if (isMultiplayer || paused || mode !== "VS_AI" || chess.turn() !== "b" || chess.isGameOver()) {
      return;
    }
    const t = setTimeout(() => {
      const m = pickChessBotMove(chessRef.current.fen(), difficulty);
      if (m) {
        chessRef.current.move(m);
        setLocalFen(chessRef.current.fen());
        sfx.move(soundVol);
        if (chessRef.current.isGameOver() && !reportedRef.current) {
          reportedRef.current = true;
          reportGameOver?.({
            score: chessRef.current.isCheckmate() ? 100 : 200,
            won: false,
            summary: chessRef.current.isCheckmate() ? "Checkmate! AI wins." : "Draw!",
          });
        }
      }
    }, 350);
    return () => clearTimeout(t);
  }, [activeFen, isMultiplayer, paused, mode, difficulty, soundVol, reportGameOver, chess]);

  const legalTargets = React.useMemo(() => {
    if (!selectedSq) return new Set<string>();
    try {
      return new Set(
        chess.moves({ square: selectedSq as Square, verbose: true }).map((m) => m.to)
      );
    } catch {
      return new Set<string>();
    }
  }, [chess, selectedSq]);

  const handleSquareSelect = React.useCallback(
    (sq: string) => {
      if (paused || chess.isGameOver()) return;
      if (isMultiplayer) {
        if (snapshot?.phase !== "playing" || snapshot?.currentTurnSessionId !== mySessionId) {
          return;
        }
      } else if (mode === "VS_AI" && chess.turn() === "b") {
        return;
      }

      if (selectedSq && legalTargets.has(sq)) {
        if (isMultiplayer && room) {
          room.send("move", { from: selectedSq, to: sq, promotion: "q" });
        } else {
          chessRef.current.move({ from: selectedSq as Square, to: sq as Square, promotion: "q" });
          setLocalFen(chessRef.current.fen());
          sfx.move(soundVol);
          if (chessRef.current.isGameOver() && !reportedRef.current) {
            reportedRef.current = true;
            const won = chessRef.current.isCheckmate();
            reportGameOver?.({
              score: won ? 500 : 200,
              won,
              summary: won ? "Checkmate! You win!" : "Draw!",
            });
          }
        }
        setSelectedSq(null);
        return;
      }

      const piece = chess.get(sq as Square);
      const myCol = isMultiplayer ? (isWhitePlayer ? "w" : "b") : chess.turn();
      if (piece && piece.color === myCol) {
        setSelectedSq(sq === selectedSq ? null : sq);
        sfx.click(soundVol);
      } else {
        setSelectedSq(null);
      }
    },
    [
      paused,
      chess,
      isMultiplayer,
      snapshot,
      mySessionId,
      mode,
      selectedSq,
      legalTargets,
      room,
      soundVol,
      reportGameOver,
      isWhitePlayer,
    ]
  );

  // Render 3D Board & Pieces
  React.useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 680;
    const h = 420;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 60);
    const baseAngle = isWhitePlayer ? camAngle : camAngle + Math.PI;
    camera.position.set(
      Math.sin(baseAngle) * camDist,
      camDist * 0.85,
      Math.cos(baseAngle) * camDist
    );
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(6, 12, 8);
    scene.add(dir);

    const bt = BOARD_THEMES[chessPrefs.boardTheme];
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.3, 8.8),
      new THREE.MeshStandardMaterial({ color: bt.frame, roughness: 0.6 })
    );
    frame.position.y = -0.16;
    scene.add(frame);

    const clickables: THREE.Object3D[] = [];
    const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const board = chess.board();

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = `${files[f]}${8 - r}`;
        const x = f - 3.5;
        const z = r - 3.5;
        const isDark = (r + f) % 2 === 1;
        const isSel = selectedSq === sq;
        const isLegal = legalTargets.has(sq);

        const tileMat = new THREE.MeshStandardMaterial({
          color: isSel ? 0x3b82f6 : isDark ? bt.dark : bt.light,
          roughness: 0.5,
        });
        const tile = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 1), tileMat);
        tile.position.set(x, 0, z);
        tile.userData = { sq };
        scene.add(tile);
        clickables.push(tile);

        if (isLegal) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.18, 0.3, 20),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(x, 0.05, z);
          scene.add(ring);
        }

        const p = board[r][f];
        if (p) {
          const mesh = buildChessPieceMesh(p.type, p.color, chessPrefs.pieceTheme);
          mesh.position.set(x, 0.04, z);
          mesh.traverse((child) => {
            child.userData = { sq };
          });
          scene.add(mesh);
          clickables.push(mesh);
        }
      }
    }

    renderer.render(scene, camera);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, true);
      if (hits.length > 0) {
        const sq = hits[0].object.userData?.sq as string | undefined;
        if (sq) handleSquareSelect(sq);
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);

    return () => {
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.dispose();
    };
  }, [
    chess,
    chessPrefs,
    selectedSq,
    legalTargets,
    camAngle,
    camDist,
    isWhitePlayer,
    handleSquareSelect,
  ]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full">
        <div className="flex items-center gap-2">
          <Badge variant={chess.turn() === "w" ? "primary" : "secondary"}>
            {chess.turn() === "w" ? "White's Turn" : "Black's Turn"}
          </Badge>
          {chess.isCheck() && <Badge variant="danger">Check!</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="icon" variant="secondary" onClick={() => setCamAngle((a) => a + Math.PI / 4)} title="Rotate board">
            <RotateCw className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="secondary" onClick={() => setCamDist((d) => Math.max(6, d - 1))} title="Zoom in">
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="secondary" onClick={() => setCamDist((d) => Math.min(13, d + 1))} title="Zoom out">
            <ZoomOut className="h-4 w-4" />
          </Button>
          {!isMultiplayer && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  chessRef.current.undo();
                  if (mode === "VS_AI" && chessRef.current.turn() === "b") chessRef.current.undo();
                  setLocalFen(chessRef.current.fen());
                }}
              >
                <Undo2 className="h-3.5 w-3.5" />Undo
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const hint = pickChessBotMove(chessRef.current.fen(), "hard");
                  if (hint) setSelectedSq(hint.from);
                }}
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-400" />Hint
              </Button>
              <Button
                size="sm"
                variant={puzzleIdx !== null ? "primary" : "outline"}
                onClick={() => setPuzzleIdx((i) => (i === null ? 0 : i + 1 < PUZZLES.length ? i + 1 : null))}
              >
                <Puzzle className="h-3.5 w-3.5" />
                {puzzleIdx !== null ? PUZZLES[puzzleIdx].name : "Puzzles"}
              </Button>
            </>
          )}
          <Button size="sm" variant="primary" onClick={() => setCustomizeOpen(true)}>
            <Palette className="h-3.5 w-3.5" />
            3D Theme
          </Button>
        </div>
      </div>

      <div
        ref={mountRef}
        className="w-full h-[420px] rounded-2xl overflow-hidden border border-slate-800 cursor-pointer"
      />

      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="3D Chess Customization">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#525252] mb-2">Board Theme</p>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(BOARD_THEMES) as Array<ChessPrefs["boardTheme"]>).map((k) => (
                <button
                  key={k}
                  onClick={() => updateChessPrefs({ boardTheme: k })}
                  className={`rounded-xl border px-3 py-2 text-xs text-left cursor-pointer ${
                    chessPrefs.boardTheme === k
                      ? "border-[#171717] bg-[#171717] text-white"
                      : "border-[#E7E5E4] bg-white text-[#525252] hover:bg-[#FAFAF9]"
                  }`}
                >
                  {BOARD_THEMES[k].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#525252] mb-2">3D Piece Style</p>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(PIECE_THEMES) as Array<ChessPrefs["pieceTheme"]>).map((k) => (
                <button
                  key={k}
                  onClick={() => updateChessPrefs({ pieceTheme: k })}
                  className={`rounded-xl border px-3 py-2 text-xs text-left cursor-pointer ${
                    chessPrefs.pieceTheme === k
                      ? "border-[#171717] bg-[#171717] text-white"
                      : "border-[#E7E5E4] bg-white text-[#525252] hover:bg-[#FAFAF9]"
                  }`}
                >
                  {PIECE_THEMES[k].label}
                </button>
              ))}
            </div>
          </div>

          <Button variant="primary" className="w-full" onClick={() => setCustomizeOpen(false)}>
            Apply
          </Button>
        </div>
      </Modal>
    </div>
  );
}
