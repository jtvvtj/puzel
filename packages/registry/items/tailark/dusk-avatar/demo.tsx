import { Avatar, AvatarImage, AvatarFallback } from './avatar'

const PEOPLE = [
  { name: 'Lucía Martín', src: 'https://i.pravatar.cc/120?img=47' },
  { name: 'Diego Romero', src: 'https://i.pravatar.cc/120?img=12' },
  { name: 'Sara Gil', src: '' },
]

export default function Demo() {
  return (
    <div className="flex items-center gap-4 p-6">
      {PEOPLE.map((p) => (
        <Avatar key={p.name} className="size-12">
          {p.src && <AvatarImage src={p.src} alt={p.name} />}
          <AvatarFallback>{p.name.split(' ').map((w) => w[0]).join('')}</AvatarFallback>
        </Avatar>
      ))}
    </div>
  )
}
