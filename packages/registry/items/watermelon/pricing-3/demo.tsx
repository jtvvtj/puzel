import { Pricing3 } from '@reg/watermelon/pricing-3/pricing-3';

export default function Demo() {
  return (
    <Pricing3
      badgeText="Precios"
      title="Planes que crecen con tu equipo"
      subtitle="Elige el plan que mejor se adapte a tu negocio. Cambia o cancela cuando quieras."
      enterprisePlan={{
        title: 'Empresa',
        description: 'Infraestructura dedicada, SSO y acompañamiento personalizado para grandes equipos.',
        buttonText: 'Hablar con ventas',
        footnote: 'Precio a medida según volumen',
      }}
      plans={[
        {
          id: 'inicial',
          name: 'Inicial',
          price: '$0',
          description: 'Ideal para probar la plataforma.',
          features: [{ text: 'Hasta 3 usuarios' }, { text: '2 proyectos activos' }, { text: 'Soporte de la comunidad' }],
          buttonText: 'Crear cuenta',
          buttonVariant: 'outline',
        },
        {
          id: 'equipo',
          name: 'Equipo',
          price: '$19.990',
          description: 'Para equipos que colaboran a diario.',
          isPopular: true,
          popularBadgeText: 'Más popular',
          features: [{ text: 'Hasta 20 usuarios' }, { text: 'Proyectos ilimitados' }, { text: 'Automatizaciones' }, { text: 'Soporte prioritario' }],
          buttonText: 'Probar 14 días gratis',
        },
      ]}
      footerText="Todos los precios están en CLP e incluyen IVA."
    />
  );
}
