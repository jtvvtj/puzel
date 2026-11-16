import { useState } from 'react';
import { OnboardingSetup } from '@reg/watermelon/onboarding-setup/onboarding-setup';

export default function Demo() {
  const [focus, setFocus] = useState('ventas');
  const [revenue, setRevenue] = useState('');
  const [role, setRole] = useState('');
  const [step, setStep] = useState(1);
  return (
    <OnboardingSetup
      title="Cuéntanos sobre tu negocio"
      subtitle="Personalizaremos tu espacio de trabajo según tus objetivos."
      focusOptions={[
        { id: 'ventas', label: 'Ventas' },
        { id: 'marketing', label: 'Marketing' },
        { id: 'operaciones', label: 'Operaciones' },
        { id: 'finanzas', label: 'Finanzas' },
      ]}
      selectedFocus={focus}
      onFocusChange={setFocus}
      revenue={revenue}
      onRevenueChange={setRevenue}
      role={role}
      onRoleChange={setRole}
      step={step}
      totalSteps={4}
      onContinue={() => setStep((s) => (s % 4) + 1)}
      imageUrl="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&q=80"
    />
  );
}
