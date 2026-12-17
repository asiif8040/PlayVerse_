import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";
import { BaseRoomState } from "../schemas/BaseRoomState.js";
import { BaseGameRoom } from "./BaseGameRoom.js";

export class ShipSchema extends Schema {
  @type("string") sessionId: string = "";
  @type("number") x: number = 400;
  @type("number") y: number = 260;
  @type("number") angle: number = 0;
  @type("number") hp: number = 100;
  @type("boolean") alive: boolean = true;
  @type("string") color: string = "#38BDF8";
}

export class BulletSchema extends Schema {
  @type("string") id: string = "";
  @type("string") ownerId: string = "";
  @type("number") x: number = 0;
  @type("number") y: number = 0;
  @type("number") vx: number = 0;
  @type("number") vy: number = 0;
}

export class SpaceShooterState extends BaseRoomState {
  @type("number") width: number = 800;
  @type("number") height: number = 520;
  @type({ map: ShipSchema }) ships = new MapSchema<ShipSchema>();
  @type([BulletSchema]) bullets = new ArraySchema<BulletSchema>();
}

interface ShipInput {
  up?: boolean;
  down?: boolean;
  left?: boolean;
  right?: boolean;
  angle?: number;
  shoot?: boolean;
}

const SHIP_COLORS = ["#38BDF8", "#F43F5E", "#10B981", "#FACC15"];

export class SpaceShooterRoom extends BaseGameRoom<SpaceShooterState> {
  protected readonly gameId = "space-shooter";
  maxClients = 4;
  minPlayers = 2;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private inputs = new Map<string, ShipInput>();
  private lastShotAt = new Map<string, number>();

  protected createInitialState(): SpaceShooterState {
    return new SpaceShooterState();
  }

  async onCreate(options: Record<string, unknown>) {
    await super.onCreate(options);

    this.onMessage("input", (client, payload: ShipInput) => {
      if (!this.rateLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "playing") return;
      this.inputs.set(client.sessionId, payload ?? {});
    });
  }

  protected onGameStart(): void {
    this.state.ships.clear();
    this.state.bullets.clear();
    this.inputs.clear();
    this.state.turnTimeRemaining = 90;

    const spawns = [
      { x: 140, y: 140 },
      { x: 660, y: 380 },
      { x: 660, y: 140 },
      { x: 140, y: 380 },
    ];

    Array.from(this.state.players.values()).forEach((p, idx) => {
      p.score = 0;
      const ship = new ShipSchema();
      ship.sessionId = p.sessionId;
      ship.x = spawns[idx % spawns.length].x;
      ship.y = spawns[idx % spawns.length].y;
      ship.hp = 100;
      ship.alive = true;
      ship.color = SHIP_COLORS[idx % SHIP_COLORS.length];
      this.state.ships.set(p.sessionId, ship);
    });

    this.tickInterval = setInterval(() => this.stepSimulation(), 33);
    this.timerInterval = setInterval(() => {
      if (this.state.phase !== "playing") return;
      this.state.turnTimeRemaining = Math.max(0, this.state.turnTimeRemaining - 1);
      if (this.state.turnTimeRemaining <= 0) {
        this.clearIntervals();
        const sorted = Array.from(this.state.players.values()).sort(
          (a, b) => b.score - a.score
        );
        if (sorted[0] && sorted[1] && sorted[0].score === sorted[1].score) {
          this.finishMatch("draw", "Time expired — Draw!");
        } else if (sorted[0]) {
          this.finishMatch(
            sorted[0].sessionId,
            `${sorted[0].username} wins with ${sorted[0].score} pts!`
          );
        }
      }
    }, 1000);
  }

  protected onGameReset(): void {
    this.clearIntervals();
    this.state.ships.clear();
    this.state.bullets.clear();
  }

  private stepSimulation() {
    if (this.state.phase !== "playing") return;
    const speed = 5.5;
    const now = Date.now();

    for (const ship of this.state.ships.values()) {
      if (!ship.alive) continue;
      const inp = this.inputs.get(ship.sessionId);
      if (!inp) continue;

      if (inp.up) ship.y = Math.max(24, ship.y - speed);
      if (inp.down) ship.y = Math.min(this.state.height - 24, ship.y + speed);
      if (inp.left) ship.x = Math.max(24, ship.x - speed);
      if (inp.right) ship.x = Math.min(this.state.width - 24, ship.x + speed);
      if (typeof inp.angle === "number" && Number.isFinite(inp.angle)) {
        ship.angle = inp.angle;
      }

      if (inp.shoot && now - (this.lastShotAt.get(ship.sessionId) ?? 0) > 220) {
        this.lastShotAt.set(ship.sessionId, now);
        const bullet = new BulletSchema();
        bullet.id = Math.random().toString(36).slice(2, 9);
        bullet.ownerId = ship.sessionId;
        bullet.x = ship.x + Math.cos(ship.angle) * 24;
        bullet.y = ship.y + Math.sin(ship.angle) * 24;
        bullet.vx = Math.cos(ship.angle) * 12;
        bullet.vy = Math.sin(ship.angle) * 12;
        this.state.bullets.push(bullet);
      }
    }

    // Move bullets & check hits
    for (let i = this.state.bullets.length - 1; i >= 0; i--) {
      const b = this.state.bullets[i];
      b.x += b.vx;
      b.y += b.vy;

      if (b.x < 0 || b.y < 0 || b.x > this.state.width || b.y > this.state.height) {
        this.state.bullets.splice(i, 1);
        continue;
      }

      for (const ship of this.state.ships.values()) {
        if (!ship.alive || ship.sessionId === b.ownerId) continue;
        const dx = ship.x - b.x;
        const dy = ship.y - b.y;
        if (dx * dx + dy * dy < 22 * 22) {
          ship.hp = Math.max(0, ship.hp - 25);
          this.state.bullets.splice(i, 1);
          if (ship.hp <= 0) {
            ship.alive = false;
            const shooter = this.state.players.get(b.ownerId);
            if (shooter) shooter.score += 100;
            setTimeout(() => {
              if (this.state.phase !== "playing") return;
              ship.hp = 100;
              ship.alive = true;
              ship.x = 100 + Math.random() * (this.state.width - 200);
              ship.y = 100 + Math.random() * (this.state.height - 200);
            }, 2500);
          }
          break;
        }
      }
    }
  }

  private clearIntervals() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  onDispose() {
    this.clearIntervals();
  }
}
