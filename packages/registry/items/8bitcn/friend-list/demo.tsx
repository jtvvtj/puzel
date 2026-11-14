import { FriendList } from "@reg/8bitcn/friend-list/friend-list";

const players = [
  { id: 1, name: "PixelKnight", status: "online" as const, avatarFallback: "PK", activity: "En el lobby" },
  { id: 2, name: "Luna_Maga", status: "ingame" as const, avatarFallback: "LM", activity: "Mazmorra 4-2" },
  { id: 3, name: "DragonSlayer", status: "away" as const, avatarFallback: "DS", activity: "Ausente 10 min" },
  { id: 4, name: "RetroRogue", status: "offline" as const, avatarFallback: "RR", activity: "Visto hace 2 días" },
];

export default function FriendListDemo() {
  return (
    <div className="w-full max-w-sm">
      <FriendList players={players} showstatus showactivity />
    </div>
  );
}
