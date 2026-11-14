import { Leaderboard } from "@reg/8bitcn/leaderboard/leaderboard";

const players = [
  { id: "1", name: "PixelKnight", score: 98450, avatarFallback: "PK" },
  { id: "2", name: "Luna_Maga", score: 87210, avatarFallback: "LM" },
  { id: "3", name: "DragonSlayer", score: 76980, avatarFallback: "DS" },
  { id: "4", name: "RetroRogue", score: 65400, avatarFallback: "RR" },
  { id: "5", name: "Tú", score: 54120, avatarFallback: "TU" },
];

export default function LeaderboardDemo() {
  return (
    <div className="w-full max-w-md">
      <Leaderboard players={players} title="Clasificación semanal" currentPlayerId="5" showRank showAvatar />
    </div>
  );
}
