import { OnboardingChecklist } from '@reg/watermelon/onboarding-checklist/onboarding-checklist';

export default function Demo() {
  return (
    <OnboardingChecklist
      title="Primeros pasos"
      steps={[
        { id: 1, title: 'Crea tu cuenta', isCompleted: true },
        { id: 2, title: 'Completa tu perfil', isCompleted: true },
        { id: 3, title: 'Conecta tu calendario', isCompleted: false },
        { id: 4, title: 'Invita a tu equipo', isCompleted: false },
        { id: 5, title: 'Crea tu primer proyecto', isCompleted: false },
      ]}
    />
  );
}
