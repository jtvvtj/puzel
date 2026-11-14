import { SaveSlots } from "@reg/8bitcn/save-slots/save-slots";

const slots = [
  { id: "1", isEmpty: false, name: "Castillo del Norte", timestamp: "2026-11-12 21:40", description: "Nivel 18 · 12 h 30 min" },
  { id: "2", isEmpty: false, name: "Cueva de cristal", timestamp: "2026-11-10 18:05", description: "Nivel 14 · 9 h 12 min" },
  { id: "3", isEmpty: true },
];

export default function SaveSlotsDemo() {
  return (
    <div className="w-full max-w-md">
      <SaveSlots slots={slots} title="Cargar partida" showTimestamp />
    </div>
  );
}
