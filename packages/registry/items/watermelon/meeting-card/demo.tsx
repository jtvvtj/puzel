import { MeetingCard } from '@reg/watermelon/meeting-card/meeting-card';

export default function Demo() {
  return (
    <MeetingCard
      title="Revisión semanal de producto"
      date="Jueves, 20 de noviembre"
      time="10:00 – 11:00"
      duration="1 hora"
      meetingLink="meet.ejemplo.com/rev-producto"
      notification="10 minutos antes"
      recording
      aiNotes
      description="Repasamos el avance del sprint, bloqueos del equipo y prioridades para la próxima semana."
      participants={[
        { name: 'Lucía', avatar: 'https://i.pravatar.cc/80?img=47' },
        { name: 'Martín', avatar: 'https://i.pravatar.cc/80?img=12' },
        { name: 'Sofía', avatar: 'https://i.pravatar.cc/80?img=32' },
        { name: 'Diego', avatar: 'https://i.pravatar.cc/80?img=15' },
        { name: 'Ana', avatar: 'https://i.pravatar.cc/80?img=44' },
      ]}
    />
  );
}
