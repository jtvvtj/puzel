import { Pricing1, type PricingPlan } from '@reg/watermelon/pricing-1/pricing-1';

const plans: PricingPlan[] = [
  {
    id: 'basico',
    title: 'Básico',
    description: 'Para emprendedores que están comenzando.',
    price: '$9.990',
    priceSuffix: '/mes',
    features: [{ text: '1 proyecto' }, { text: '5 GB de almacenamiento' }, { text: 'Soporte por correo' }],
    buttonText: 'Comenzar gratis',
  },
  {
    id: 'pro',
    title: 'Pro',
    description: 'Para equipos pequeños en crecimiento.',
    price: '$24.990',
    priceSuffix: '/mes',
    features: [{ text: 'Proyectos ilimitados' }, { text: '100 GB de almacenamiento' }, { text: 'Integraciones avanzadas' }, { text: 'Soporte prioritario' }],
    buttonText: 'Elegir Pro',
    isPopular: true,
  },
  {
    id: 'empresa',
    title: 'Empresa',
    description: 'Para organizaciones con necesidades avanzadas.',
    price: '$79.990',
    priceSuffix: '/mes',
    features: [{ text: 'Todo lo del plan Pro' }, { text: 'SSO y auditoría' }, { text: 'Gestor de cuenta dedicado' }, { text: 'SLA de 99,9 %' }],
    buttonText: 'Contactar a ventas',
  },
];

export default function Demo() {
  return <Pricing1 plans={plans} />;
}
