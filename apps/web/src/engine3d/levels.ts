export type WeatherType = "sunny" | "rain" | "fog" | "night" | "sunset";

export type JungleTier =
  | "Jungle Training"
  | "Dangerous Jungle"
  | "Ancient Temple"
  | "Mountain & Waterfall"
  | "Extreme Escape";

export interface JungleStage {
  level: number;
  name: string;
  tier: JungleTier;
  environment: "Deep Jungle" | "Temple Ruins" | "Mountain Caves" | "Volcanic Temple";
  weather: WeatherType;
  targetDistance: number; // ~120-180s at 17.5-25.5 m/s
  baseSpeedMps: number;
  obstacleIntervalSec: number;
  allowMovingTraps: boolean;
  allowBridges: boolean;
}

const JUNGLE_NAMES = [
  "Jungle Entrance",
  "Ancient Path",
  "Fallen Canopy",
  "Mossy Crossing",
  "Broken Bridge",
  "Vine Gorge",
  "Shadow Trail",
  "Panther Ridge",
  "Temple Courtyard",
  "Stone Labyrinth",
  "Rotating Blades",
  "Forgotten Sanctum",
  "Waterfall Trail",
  "Misty Cliffs",
  "Mountain Pass",
  "Sunken Bridge",
  "Obsidian Gate",
  "Lava Ruins",
  "Cursed Descent",
  "Final Escape",
];

const WEATHERS: WeatherType[] = ["sunny", "sunny", "rain", "fog", "sunset", "night"];

export const JUNGLE_STAGES: JungleStage[] = JUNGLE_NAMES.map((name, idx) => {
  const level = idx + 1;
  const tier: JungleTier =
    level <= 4
      ? "Jungle Training"
      : level <= 8
      ? "Dangerous Jungle"
      : level <= 12
      ? "Ancient Temple"
      : level <= 16
      ? "Mountain & Waterfall"
      : "Extreme Escape";

  const environment: JungleStage["environment"] =
    level <= 6
      ? "Deep Jungle"
      : level <= 12
      ? "Temple Ruins"
      : level <= 16
      ? "Mountain Caves"
      : "Volcanic Temple";

  const baseSpeedMps = Number((17.5 + idx * 0.42).toFixed(1));
  const targetSec = 125 + idx * 2.5;
  const targetDistance = Math.round((baseSpeedMps * targetSec) / 50) * 50;

  return {
    level,
    name,
    tier,
    environment,
    weather: WEATHERS[idx % WEATHERS.length],
    targetDistance,
    baseSpeedMps,
    obstacleIntervalSec: Math.max(0.85, Number((1.75 - idx * 0.042).toFixed(2))),
    allowMovingTraps: level >= 5,
    allowBridges: level >= 5,
  };
});

export interface HorizonEvent {
  level: number;
  name: string;
  environment: "Coastal Highway" | "Mountain Roads" | "Modern City" | "Desert Highway" | "Snow Pass";
  weather: WeatherType;
  targetDistance: number;
  trafficDensity: number;
  aiCount: number;
}

const HORIZON_ENVS: HorizonEvent["environment"][] = [
  "Coastal Highway",
  "Mountain Roads",
  "Modern City",
  "Desert Highway",
  "Snow Pass",
];

export const HORIZON_EVENTS: HorizonEvent[] = Array.from({ length: 20 }, (_, i) => ({
  level: i + 1,
  name: `${HORIZON_ENVS[i % HORIZON_ENVS.length]} — Stage ${Math.floor(i / 5) + 1}`,
  environment: HORIZON_ENVS[i % HORIZON_ENVS.length],
  weather: WEATHERS[(i + 1) % WEATHERS.length],
  targetDistance: 600 + i * 160,
  trafficDensity: Math.min(0.9, 0.35 + i * 0.028),
  aiCount: i >= 2 ? Math.min(3, 1 + Math.floor(i / 6)) : 0,
}));

export interface ParkingChallenge {
  level: number;
  name: string;
  environment: "Shopping Mall" | "Underground Garage" | "Multi-Storey" | "Airport Lot";
  bayX: number;
  bayZ: number;
  bayRotY: number; // 0 = straight, Math.PI/2 = parallel
  timeLimitSec: number;
  cones: [number, number][];
  parkedCars: [number, number, number][]; // x, z, rotY
}

const PARKING_ENVS: ParkingChallenge["environment"][] = [
  "Shopping Mall",
  "Underground Garage",
  "Multi-Storey",
  "Airport Lot",
];

export const PARKING_CHALLENGES: ParkingChallenge[] = Array.from({ length: 30 }, (_, i) => {
  const isParallel = i % 3 === 1;
  const bayX = isParallel ? 5.2 : (i % 2 === 0 ? -4.5 : 4.5);
  const bayZ = -10 - (i % 5) * 2.2;
  const cones: [number, number][] = [
    [bayX - 2.2, bayZ - 2.4],
    [bayX + 2.2, bayZ - 2.4],
    [(i % 2 === 0 ? 1.5 : -1.5), -4],
  ];
  if (i >= 5) cones.push([0, -7]);
  if (i >= 12) cones.push([-2.5, -9], [2.5, -9]);

  const parkedCars: [number, number, number][] = [
    [bayX - 4.2, bayZ, 0],
    [bayX + 4.2, bayZ, 0],
  ];

  return {
    level: i + 1,
    name: isParallel
      ? `Parallel Precision #${i + 1}`
      : i >= 18
        ? `Master Reverse #${i + 1}`
        : `Bay Challenge #${i + 1}`,
    environment: PARKING_ENVS[i % PARKING_ENVS.length],
    bayX,
    bayZ,
    bayRotY: isParallel ? Math.PI / 2 : 0,
    timeLimitSec: Math.max(35, 75 - i),
    cones,
    parkedCars,
  };
});
