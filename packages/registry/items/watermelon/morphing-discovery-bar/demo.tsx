import { Compass, Flame, Music, Utensils } from 'lucide-react';
import { MorphingDiscoveryBar } from '@reg/watermelon/morphing-discovery-bar/morphing-discovery-bar';

export default function Demo() {
  return (
    <MorphingDiscoveryBar
      categories={[
        { id: 'explorar', label: 'Explorar', icon: <Compass className="size-4" />, activeColor: '#e0e7ff', activeTextColor: '#4338ca' },
        { id: 'tendencias', label: 'Tendencias', icon: <Flame className="size-4" />, activeColor: '#ffedd5', activeTextColor: '#c2410c' },
        { id: 'musica', label: 'Música', icon: <Music className="size-4" />, activeColor: '#fce7f3', activeTextColor: '#be185d' },
        { id: 'comida', label: 'Comida', icon: <Utensils className="size-4" />, activeColor: '#dcfce7', activeTextColor: '#15803d' },
      ]}
    />
  );
}
