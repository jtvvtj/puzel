import { StatusPicker } from '@reg/watermelon/status-picker/status-picker';

export default function Demo() {
  return (
    <StatusPicker
      items={[
        { id: 1, emoji: '🟢', name: 'Disponible' },
        { id: 2, emoji: '🎯', name: 'Concentrado' },
        { id: 3, emoji: '🍽️', name: 'Almorzando' },
        { id: 4, emoji: '✈️', name: 'De viaje' },
        { id: 5, emoji: '🤒', name: 'Enfermo' },
      ]}
    />
  );
}
