import { Home, Search, Bell, User } from 'lucide-react';
import { DiscreteTabs } from '@reg/watermelon/discrete-tabs/discrete-tabs';

export default function Demo() {
  return (
    <DiscreteTabs
      defaultTab="inicio"
      tabs={[
        { id: 'inicio', label: 'Inicio', icon: <Home className="size-5" />, activeColor: 'text-blue-500' },
        { id: 'buscar', label: 'Buscar', icon: <Search className="size-5" />, activeColor: 'text-emerald-500' },
        { id: 'avisos', label: 'Avisos', icon: <Bell className="size-5" />, activeColor: 'text-amber-500' },
        { id: 'perfil', label: 'Perfil', icon: <User className="size-5" />, activeColor: 'text-rose-500' },
      ]}
    />
  );
}
