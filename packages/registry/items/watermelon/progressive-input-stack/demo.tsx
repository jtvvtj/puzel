import { ProgressiveInputStack, type StepData } from '@reg/watermelon/progressive-input-stack/progressive-input-stack';

const steps: StepData[] = [
  { id: 'nombre', label: 'Nombre completo', type: 'text', placeholder: 'Camila Rojas' },
  { id: 'correo', label: 'Correo electrónico', type: 'text', placeholder: 'camila@empresa.cl' },
  { id: 'empresa', label: 'Empresa', type: 'text', placeholder: 'Andes Digital SpA' },
  { id: 'boletin', label: 'Recibir novedades por correo', type: 'toggle' },
];

export default function Demo() {
  return <ProgressiveInputStack steps={steps} />;
}
