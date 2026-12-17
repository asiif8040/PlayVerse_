import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";
import { BaseRoomState } from "../schemas/BaseRoomState.js";
import { BaseGameRoom } from "./BaseGameRoom.js";

export class SnakeSegmentSchema extends Schema {
  @type("number") x: number = 0;
  @type("number") y: number = 0;
}

export class SnakePlayerSchema extends Schema {
  @type("string") sessionId: string = "";
  @type("string") color: string = "#3B82F6";
  @type("string") direction: string = "right";
  @type("boolean") alive: boolean = true;
  @type([SnakeSegmentSchema]) segments = new ArraySchema<SnakeSegmentSchema>();
}

export class OrbSchema extends Schema {
  @type("string") id: string = "";
  @type("number") x: number = 0;
  @type("number") y: number = 0;
}

export class SnakeArenaState extends BaseRoomState {
  @type("number") gridSize: number = 24;
  @type({ map: SnakePlayerSchema }) snakes = new MapSchema<SnakePlayerSchema>();
  @type([OrbSchema]) orbs = new ArraySchema<OrbSchema>();
}

const COLORS = ["#38BDF8", "#A855F7", "#10B981", "#F59E0B", "#F43F5E", "#22D3EE"];
const OPPOSITE: Record<string, string> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

export class SnakeArenaRoom extends BaseGameRoom<SnakeArenaState> {
  protected readonly gameId = "snake-arena";
  maxClients = 6;
  minPlayers = 2;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private pendingDirs = new Map<string, string>();

  protected createInitialState(): SnakeArenaState {
    return new SnakeArenaState();
  }

  async onCreate(options: Record<string, unknown>) {
    await super.onCreate(options);

    this.onMessage("dir", (client, payload: { dir?: string }) => {
      if (!this.rateLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "playing") return;
      const dir = payload?.dir;
      if (!dir || !["up", "down", "left", "right"].includes(dir)) return;
      const snake = this.state.snakes.get(client.sessionId);
      if (!snake || !snake.alive) return;
      if (OPPOSITE[snake.direction] === dir) return;
      this.pendingDirs.set(client.sessionId, dir);
    });
  }

  protected onGameStart(): void {
    this.state.snakes.clear();
    this.state.orbs.clear();
    this.pendingDirs.clear();

    const players = Array.from(this.state.players.values());
    const spawns = [
      { x: 4, y: 4, dir: "right" },
      { x: 19, y: 19, dir: "left" },
      { x: 19, y: 4, dir: "down" },
      { x: 4, y: 19, dir: "up" },
      { x: 12, y: 4, dir: "down" },
      { x: 12, y: 19, dir: "up" },
    ];

    players.forEach((p, idx) => {
      p.score = 0;
      const sp = spawns[idx % spawns.length];
      const snake = new SnakePlayerSchema();
      snake.sessionId = p.sessionId;
      snake.color = COLORS[idx % COLORS.length];
      snake.direction = sp.dir;
      snake.alive = true;
      for (let i = 0; i < 3; i++) {
        const seg = new SnakeSegmentSchema();
        seg.x = sp.x - (sp.dir === "right" ? i : sp.dir === "left" ? -i : 0);
        seg.y = sp.y - (sp.dir === "down" ? i : sp.dir === "up" ? -i : 0);
        snake.segments.push(seg);
      }
      this.state.snakes.set(p.sessionId, snake);
    });

    for (let i = 0; i < 6; i++) {
      this.spawnOrb();
    }

    this.tickInterval = setInterval(() => this.stepSimulation(), 125);
  }

  protected onGameReset(): void {
    this.clearTick();
    this.state.snakes.clear();
    this.state.orbs.clear();
  }

  protected onPlayerForfeit(sessionId: string): void {
    const snake = this.state.snakes.get(sessionId);
    if (snake) snake.alive = false;
    this.checkEndCondition();
  }

  private stepSimulation() {
    if (this.state.phase !== "playing") {
      this.clearTick();
      return;
    }

    const occupied = new Set<string>();
    for (const snake of this.state.snakes.values()) {
      if (!snake.alive) continue;
      for (const seg of snake.segments) {
        occupied.add(`${seg.x},${seg.y}`);
      }
    }

    for (const snake of this.state.snakes.values()) {
      if (!snake.alive || snake.segments.length === 0) continue;
      const nextDir = this.pendingDirs.get(snake.sessionId);
      if (nextDir && OPPOSITE[snake.direction] !== nextDir) {
        snake.direction = nextDir;
      }
      this.pendingDirs.delete(snake.sessionId);

      const head = snake.segments[0];
      let nx = head.x;
      let ny = head.y;
      if (snake.direction === "up") ny--;
      else if (snake.direction === "down") ny++;
      else if (snake.direction === "left") nx--;
      else if (snake.direction === "right") nx++;

      if (
        nx < 0 ||
        ny < 0 ||
        nx >= this.state.gridSize ||
        ny >= this.state.gridSize ||
        occupied.has(`${nx},${ny}`)
      ) {
        snake.alive = false;
        const p = this.state.players.get(snake.sessionId);
        if (p) this.pushSystemMessage(`${p.username} crashed!`);
        continue;
      }

      const newHead = new SnakeSegmentSchema();
      newHead.x = nx;
      newHead.y = ny;
      snake.segments.unshift(newHead);
      occupied.add(`${nx},${ny}`);

      const orbIdx = this.state.orbs.findIndex((o) => o.x === nx && o.y === ny);
      if (orbIdx !== -1) {
        this.state.orbs.splice(orbIdx, 1);
        const p = this.state.players.get(snake.sessionId);
        if (p) p.score += 10;
        this.spawnOrb();
      } else {
        snake.segments.pop();
      }
    }

    this.checkEndCondition();
  }

  private checkEndCondition() {
    const aliveSnakes = Array.from(this.state.snakes.values()).filter((s) => s.alive);
    if (aliveSnakes.length <= 1 && this.state.snakes.size >= 2) {
      this.clearTick();
      if (aliveSnakes.length === 1) {
        const winnerId = aliveSnakes[0].sessionId;
        const name = this.state.players.get(winnerId)?.username ?? "Winner";
        this.finishMatch(winnerId, `${name} is the last snake standing!`);
      } else {
        // Simultaneous crash: highest score wins
        const sorted = Array.from(this.state.players.values()).sort((a, b) => b.score - a.score);
        if (sorted[0] && sorted[1] && sorted[0].score === sorted[1].score) {
          this.finishMatch("draw", "Simultaneous crash — Draw!");
        } else if (sorted[0]) {
          this.finishMatch(sorted[0].sessionId, `${sorted[0].username} wins on points!`);
        }
      }
    }
  }

  private spawnOrb() {
    const orb = new OrbSchema();
    orb.id = Math.random().toString(36).slice(2, 8);
    orb.x = Math.floor(Math.random() * this.state.gridSize);
    orb.y = Math.floor(Math.random() * this.state.gridSize);
    this.state.orbs.push(orb);
  }

  private clearTick() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  onDispose() {
    this.clearTick();
  }
}
