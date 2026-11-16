import { EmojiSpreeChips } from '@reg/watermelon/emoji-spree-choice-chips/emoji-spree-choice-chips';

export default function Demo() {
  return (
    <EmojiSpreeChips
      interests={[
        { id: 'musica', label: 'Música', emoji: '🎵' },
        { id: 'viajes', label: 'Viajes', emoji: '✈️' },
        { id: 'cocina', label: 'Cocina', emoji: '🍳' },
        { id: 'deporte', label: 'Deporte', emoji: '⚽' },
        { id: 'lectura', label: 'Lectura', emoji: '📚' },
        { id: 'cine', label: 'Cine', emoji: '🎬' },
        { id: 'arte', label: 'Arte', emoji: '🎨' },
        { id: 'juegos', label: 'Videojuegos', emoji: '🎮' },
      ]}
    />
  );
}
