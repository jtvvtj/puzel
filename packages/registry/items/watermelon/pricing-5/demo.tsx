import { Pricing5, type PricingPlan } from '@reg/watermelon/pricing-5/pricing-5';

const plans: PricingPlan[] = [
  {
    id: 'personal',
    name: 'Personal',
    description: 'Lo esencial para trabajar por tu cuenta.',
    monthlyPrice: 8,
    yearlyPrice: 80,
    currency: 'US$',
    features: [{ name: '1 usuario' }, { name: '10 GB de almacenamiento' }, { name: 'Plantillas básicas' }],
    buttonText: 'Comenzar',
    buttonVariant: 'outline',
  },
  {
    id: 'negocio',
    name: 'Negocio',
    description: 'Herramientas de colaboración para tu equipo.',
    monthlyPrice: 24,
    yearlyPrice: 240,
    currency: 'US$',
    features: [{ name: 'Hasta 15 usuarios' }, { name: '200 GB de almacenamiento' }, { name: 'Reportes avanzados' }, { name: 'Soporte prioritario' }],
    buttonText: 'Elegir Negocio',
    isPopular: true,
    badge: 'Recomendado',
  },
  {
    id: 'corporativo',
    name: 'Corporativo',
    description: 'Seguridad y control para grandes organizaciones.',
    monthlyPrice: 59,
    yearlyPrice: 590,
    currency: 'US$',
    features: [{ name: 'Usuarios ilimitados' }, { name: 'Almacenamiento ilimitado' }, { name: 'SSO y auditoría' }, { name: 'Gestor de cuenta dedicado' }],
    buttonText: 'Contactar a ventas',
    buttonVariant: 'secondary',
  },
];

export default function Demo() {
  return (
    <Pricing5
      heading="Precios simples y transparentes"
      subheading="Ahorra dos meses pagando anualmente."
      monthlyLabel="Mensual"
      yearlyLabel="Anual"
      plans={plans}
    />
  );
}
