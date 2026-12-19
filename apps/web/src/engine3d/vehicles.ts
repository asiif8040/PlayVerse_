export type VehicleCategory =
  | "Sports Car"
  | "Supercar"
  | "Muscle Car"
  | "SUV"
  | "Off-Road"
  | "Hypercar";

export interface VehicleSpec {
  id: string;
  name: string;
  category: VehicleCategory;
  defaultColor: string;
  topSpeedKmh: number;
  acceleration: number; // 1-100
  handling: number; // 1-100
  braking: number; // 1-100
  length: number;
  width: number;
  height: number;
  unlockLevel: number;
}

export const VEHICLE_CATALOG: VehicleSpec[] = [
  {
    id: "apex-gt",
    name: "Apex GT",
    category: "Sports Car",
    defaultColor: "#F59E0B",
    topSpeedKmh: 255,
    acceleration: 78,
    handling: 84,
    braking: 80,
    length: 4.1,
    width: 1.85,
    height: 1.25,
    unlockLevel: 1,
  },
  {
    id: "solaris-v12",
    name: "Solaris V12",
    category: "Supercar",
    defaultColor: "#EF4444",
    topSpeedKmh: 315,
    acceleration: 90,
    handling: 88,
    braking: 86,
    length: 4.3,
    width: 1.95,
    height: 1.15,
    unlockLevel: 2,
  },
  {
    id: "titan-v8",
    name: "Titan V8",
    category: "Muscle Car",
    defaultColor: "#3B82F6",
    topSpeedKmh: 270,
    acceleration: 86,
    handling: 72,
    braking: 74,
    length: 4.4,
    width: 1.92,
    height: 1.32,
    unlockLevel: 1,
  },
  {
    id: "summit-4x4",
    name: "Summit 4x4",
    category: "SUV",
    defaultColor: "#10B981",
    topSpeedKmh: 215,
    acceleration: 66,
    handling: 74,
    braking: 78,
    length: 4.5,
    width: 2.02,
    height: 1.68,
    unlockLevel: 1,
  },
  {
    id: "dune-ranger",
    name: "Dune Ranger",
    category: "Off-Road",
    defaultColor: "#F97316",
    topSpeedKmh: 230,
    acceleration: 74,
    handling: 82,
    braking: 82,
    length: 4.35,
    width: 2.05,
    height: 1.62,
    unlockLevel: 3,
  },
  {
    id: "valkyrie-x",
    name: "Valkyrie X",
    category: "Hypercar",
    defaultColor: "#8B5CF6",
    topSpeedKmh: 365,
    acceleration: 98,
    handling: 95,
    braking: 94,
    length: 4.45,
    width: 2.0,
    height: 1.1,
    unlockLevel: 5,
  },
];

export function getVehicleById(id: string): VehicleSpec {
  return VEHICLE_CATALOG.find((v) => v.id === id) ?? VEHICLE_CATALOG[0];
}
