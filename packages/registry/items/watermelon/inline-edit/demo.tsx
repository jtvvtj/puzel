import { useState } from 'react';
import { InlineEditCard, type EventData } from '@reg/watermelon/inline-edit/inline-edit';

export default function Demo() {
  const [data, setData] = useState<EventData>({
    event: 'Lanzamiento de producto',
    date: '12 de diciembre, 2026',
    start: '18:30',
    end: '21:00',
    location: 'Centro Cultural GAM, Santiago',
    url: 'https://eventos.ejemplo.cl/lanzamiento',
    desc: 'Presentación de la nueva plataforma, demo en vivo y cóctel de cierre.',
  });

  return <InlineEditCard title="Detalles del evento" data={data} onDataChange={setData} />;
}
