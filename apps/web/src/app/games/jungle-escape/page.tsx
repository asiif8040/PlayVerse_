import { getPublishedGames } from "@playverse/game-registry";
import { JungleEscapeDetailClient } from "@/components/games/JungleEscapeDetailClient";

export default function JungleEscapePage() {
  const games = getPublishedGames();
  const related = [
    games.find((g) => g.id === "horizon-drive"),
    games.find((g) => g.id === "3d-ball-roll"),
    games.find((g) => g.id === "parking-master-3d"),
  ].filter((g): g is NonNullable<typeof g> => Boolean(g));

  return <JungleEscapeDetailClient relatedGames={related} />;
}
