import { Wallet, PiggyBank, CreditCard, TrendingUp } from 'lucide-react';
import { MinimalCarousel } from '@reg/watermelon/minimal-carousel/minimal-carousel';

export default function Demo() {
  return (
    <MinimalCarousel
      cards={[
        { id: 'saldo', title: 'Saldo disponible', value: '$12.480', color: 'bg-indigo-500', icon: Wallet },
        { id: 'ahorro', title: 'Ahorros', value: '$4.250', color: 'bg-emerald-500', icon: PiggyBank },
        { id: 'tarjeta', title: 'Tarjeta de crédito', value: '$860', color: 'bg-rose-500', icon: CreditCard },
        { id: 'inversion', title: 'Inversiones', value: '$21.300', color: 'bg-amber-500', icon: TrendingUp },
      ]}
    />
  );
}
