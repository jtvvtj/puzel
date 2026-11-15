import { CalendarWidget } from '@reg/watermelon/calendar-widget/calendar-widget';

export default function Demo() {
  return (
    <CalendarWidget
      currentMonthYear="Septiembre 2024"
      initialSelectedDate="2024-09-03"
      events={{
        '2024-09-03': [
          { title: 'Reunión de planificación', time: '09:00 – 10:00' },
          { title: 'Revisión de diseño', time: '11:30 – 12:15' },
          { title: 'Llamada con cliente', time: '16:00 – 16:45' },
        ],
        '2024-09-05': [{ title: 'Demo del sprint', time: '15:00 – 16:00' }],
        '2024-09-09': [{ title: 'Entrevista técnica', time: '10:00 – 11:00' }],
        '2024-09-12': [
          { title: 'Almuerzo de equipo', time: '13:00 – 14:30' },
          { title: 'Retrospectiva', time: '17:00 – 18:00' },
        ],
      }}
    />
  );
}
