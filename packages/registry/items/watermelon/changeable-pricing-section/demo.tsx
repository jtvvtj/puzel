import ChangeablePricingSection from '@reg/watermelon/changeable-pricing-section/changeable-pricing-section';

export default function Demo() {
  return (
    <ChangeablePricingSection
      title="Elige tu plan"
      monthlyLabel="Mensual"
      yearlyLabel="Anual"
      footerText="Cancela cuando quieras. Sin permanencia."
      buttonText="Continuar"
      defaultPlanId="pro"
      plans={[
        {
          id: 'basico',
          name: 'Básico',
          description: 'Para proyectos personales y pruebas.',
          priceMonthly: '$9',
          priceYearly: '$90',
          featuresLabel: 'Incluye',
          features: [
            { text: '3 proyectos activos' },
            { text: '5 GB de almacenamiento' },
            { text: 'Soporte por correo' },
          ],
        },
        {
          id: 'pro',
          name: 'Pro',
          description: 'Para equipos pequeños que crecen rápido.',
          priceMonthly: '$29',
          priceYearly: '$290',
          badge: 'Popular',
          featuresLabel: 'Todo lo de Básico, más',
          features: [
            { text: 'Proyectos ilimitados' },
            { text: '100 GB de almacenamiento' },
            { text: 'Analíticas avanzadas', hasInfo: true },
          ],
        },
        {
          id: 'empresa',
          name: 'Empresa',
          description: 'Seguridad y control para organizaciones.',
          priceMonthly: '$99',
          priceYearly: '$990',
          featuresLabel: 'Todo lo de Pro, más',
          features: [
            { text: 'SSO y auditoría', hasInfo: true },
            { text: 'Soporte prioritario 24/7' },
            { text: 'Acuerdo de nivel de servicio' },
          ],
        },
      ]}
    />
  );
}
