import { useState } from 'react';
import { Sparkles, LayoutDashboard, Users, Bell } from 'lucide-react';
import { FeatureTour } from '@reg/watermelon/feature-tour/feature-tour';

export default function Demo() {
  const [open, setOpen] = useState(true);
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-full border px-4 py-2 text-sm font-medium"
      >
        Ver recorrido de nuevo
      </button>
    );
  }
  return (
    <FeatureTour
      loop
      onClose={() => setOpen(false)}
      steps={[
        {
          id: 'bienvenida',
          title: 'Bienvenido a tu espacio',
          description: 'Te mostramos en un minuto lo esencial para empezar a trabajar.',
          icon: <Sparkles className="size-6" />,
        },
        {
          id: 'panel',
          title: 'Panel de control',
          description: 'Consulta métricas clave y el estado de tus proyectos de un vistazo.',
          icon: <LayoutDashboard className="size-6" />,
        },
        {
          id: 'equipo',
          title: 'Invita a tu equipo',
          description: 'Colabora en tiempo real y asigna tareas a cada miembro.',
          icon: <Users className="size-6" />,
        },
        {
          id: 'avisos',
          title: 'Notificaciones inteligentes',
          description: 'Recibe solo los avisos importantes, cuando los necesitas.',
          icon: <Bell className="size-6" />,
        },
      ]}
    />
  );
}
