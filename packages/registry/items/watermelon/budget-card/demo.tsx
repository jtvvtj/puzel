import { BudgetCard } from '@reg/watermelon/budget-card/budget-card';

export default function Demo() {
  return (
    <BudgetCard
      month="July"
      totalBudget={4500}
      spentAmount={2860}
      breakdown={[
        { label: 'Alquiler', amount: 1600, color: '#6366f1' },
        { label: 'Supermercado', amount: 740, color: '#22c55e' },
        { label: 'Otros', amount: 520, color: '#f59e0b' },
      ]}
    />
  );
}
