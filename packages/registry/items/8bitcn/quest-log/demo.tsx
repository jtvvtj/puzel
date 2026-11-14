import { QuestLog } from "@reg/8bitcn/quest-log/quest-log";

const quests = [
  { id: "q1", title: "El bosque susurrante", shortDescription: "Encuentra al ermitaño", description: "Adéntrate en el bosque y encuentra al ermitaño que guarda el mapa antiguo.", status: "active" as const },
  { id: "q2", title: "Forja de leyendas", shortDescription: "Reúne 5 minerales", description: "Lleva cinco minerales de mithril al herrero de la aldea.", status: "pending" as const },
  { id: "q3", title: "Rescate en la torre", shortDescription: "Completada", description: "Liberaste a la princesa de la torre del hechicero.", status: "completed" as const },
  { id: "q4", title: "Carrera contra el reloj", shortDescription: "Fallida", description: "No llegaste a tiempo al puerto antes de que zarpara el barco.", status: "failed" as const },
];

export default function QuestLogDemo() {
  return (
    <div className="w-full max-w-md">
      <QuestLog quests={quests} />
    </div>
  );
}
