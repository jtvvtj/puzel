import { LabeledProgressIndicator } from '@reg/watermelon/labeled-progress-indicator/labeled-progress-indicator';

export default function Demo() {
  return (
    <LabeledProgressIndicator
      progress="62%"
      intervalMs={2000}
      labels={['Subiendo archivos…', 'Procesando imágenes…', 'Generando miniaturas…', 'Casi listo…']}
    />
  );
}
