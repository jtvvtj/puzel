import { FiShoppingCart, FiTruck, FiCreditCard, FiCheckCircle } from 'react-icons/fi';
import { StepIndicator, type Step } from '@reg/watermelon/step-indicator/step-indicator';

const steps: Step[] = [
  { id: 'carrito', label: 'Carrito', icon: FiShoppingCart },
  { id: 'envio', label: 'Envío', icon: FiTruck },
  { id: 'pago', label: 'Pago', icon: FiCreditCard },
  { id: 'confirmacion', label: 'Confirmación', icon: FiCheckCircle },
];

export default function Demo() {
  return <StepIndicator steps={steps} />;
}
