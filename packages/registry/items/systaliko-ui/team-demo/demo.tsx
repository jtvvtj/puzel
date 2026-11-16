import { TeamCard } from './team-demo';

const equipo = [
  {
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=60',
    name: 'Lucía Martín',
    role: 'Directora general',
  },
  {
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=60',
    name: 'Javier Ruiz',
    role: 'Director técnico',
  },
  {
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=60',
    name: 'Sara Gómez',
    role: 'Jefa de producto',
  },
];

export default function TeamDemo() {
  return (
    <div className="grid w-full max-w-3xl grid-cols-3 gap-4">
      {equipo.map((m) => (
        <TeamCard key={m.name} member={m} className="overflow-hidden rounded-xl border bg-card" />
      ))}
    </div>
  );
}
