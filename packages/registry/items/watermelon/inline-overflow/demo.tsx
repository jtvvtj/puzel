import { InlineOverflow } from '@reg/watermelon/inline-overflow/inline-overflow';

export default function Demo() {
  return (
    <InlineOverflow
      visibleActions={[{ label: 'Compartir' }, { label: 'Editar' }]}
      hiddenActions={[{ label: 'Duplicar' }, { label: 'Archivar' }, { label: 'Eliminar' }]}
    />
  );
}
