import { JournalNavigation } from '@reg/watermelon/journal-navigation/journal-navigation';

export default function Demo() {
  return (
    <JournalNavigation
      entries={[
        {
          id: 1,
          day: 4,
          month: 'Marzo',
          year: 2026,
          content: [
            'Hoy salí temprano a caminar por el parque. El aire frío y el silencio me ayudaron a ordenar ideas.',
            'Por la tarde terminé el primer borrador del proyecto.',
          ],
        },
        {
          id: 2,
          day: 11,
          month: 'Abril',
          year: 2026,
          content: 'Probé una receta nueva de pan casero. No quedó perfecta, pero la cocina olía increíble.',
        },
        {
          id: 3,
          day: 23,
          month: 'Mayo',
          year: 2026,
          content: [
            'Viaje corto a la costa con amigos. Atardecer naranja y conversaciones largas.',
            'Quiero volver pronto.',
          ],
        },
      ]}
    />
  );
}
