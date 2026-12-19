# PLAYVERSE V3 — Audit & Realistic 3D Expansion Plan

## 1. V2 Codebase Audit
- **What Works Well (Preserved)**:
  - Colyseus 0.17 authoritative multiplayer server (`TicTacToeRoom`, `ConnectFourRoom`, `ChessRoom`, `SnakeArenaRoom`, `SpaceShooterRoom`), 6-char room codes, reconnection, and ELO persistence.
  - Universal `GameModeSelector`, `SoloGameShell`, `SmartMatchmaking` with consent-based bot fallback, `SudokuGame`, `MinesweeperGame`, `SolitaireGame`, `MemoryMatchGame`, `SkyGlideGame`, `CityBuilderGame`, `FarmingSimGame`.
- **V2 Graphical & Gameplay Limitations**:
  - `ThreeRunnerGame`, `ThreeDrivingGame`, and `ThreeBallRollGame` used primitive single boxes (`BoxGeometry`) for characters, cars, and obstacles, with no procedural textures, no articulated character animations, no level progression map, and no vehicle customization garage.
  - `Chess` was 2D-only without 3D board/piece themes, camera rotation, or tactical puzzles.

## 2. V3 Architecture Upgrades
1. **Centralized 3D Engine & Asset Pipeline (`apps/web/src/engine3d/`)**:
   - `textures.ts`: Procedural PBR CanvasTextures (asphalt with lane markings, ancient stone blocks, wooden planks, marble, walnut, grass) with caching.
   - `models.ts`: Articulated multi-part 3D human character rig (torso, head, arms, legs with pivot joints for running/jumping/sliding/turning), sculpted multi-part 3D vehicles (Sports, Supercar, Muscle, SUV, Off-Road, Hypercar with sloped hood, cabin, windshield, spoiler, 4 wheels, headlights/taillights), and detailed environment props (multi-layered trees, boulders, temple pillars, streetlights, traffic cones, parking curbs).
   - `vehicles.ts`: Real vehicle specifications (topSpeed, acceleration, handling, braking, class) shared between Horizon Drive, Parking Master 3D, and the 3D Garage.
   - `levels.ts`: Structured level definitions for **Jungle Escape** (20 stages), **Horizon Drive** (20 career events), **Parking Master 3D** (30 challenges), and **Chess** (tactical & checkmate puzzles).
2. **Level Progression & Preferences (`useProgressionStore.ts`)**:
   - Stores unlocked levels, star ratings (1–3 stars), best scores, selected car & paint/spoiler/wheel customization, and 3D Chess board/piece theme preferences.
3. **Flagship V3 3D Games**:
   - **Jungle Escape**: Temple Run-style 3D adventure with articulated human runner, 20 stages + Endless mode, power-ups (Magnet, Shield, Speed Boost, 2x Score), and dynamic weather (Sunny, Rain, Fog, Night).
   - **Horizon Drive**: Open-world-inspired 3D racing with 6 customizable cars, interactive 3D Vehicle Garage, Chase & Cockpit cameras, RPM/speedometer/gears, AI opponents, traffic, dynamic weather, and 20 career events.
   - **Parking Master 3D**: Realistic parking simulator with sculpted cars, P/R/N/D gear shifter, steering wheel + pedals, ultrasonic parking sensor arcs, multiple camera angles (Chase, Top-Down, Rear), and 30 structured challenges.
   - **Grandmaster Chess 3D**: Interactive 3D chessboard & sculpted Staunton/Luxury/Marble/Futuristic pieces, 8 board themes, rotatable/zoomable camera, AI (Beginner–Expert), tactical puzzles, and Online Multiplayer sync.
