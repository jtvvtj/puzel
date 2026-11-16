import { Career3, type JobListing } from '@reg/watermelon/career-3/career-3'

const jobs: JobListing[] = [
  {
    id: '1',
    title: 'Ingeniera/o Frontend Senior',
    description: 'Construye interfaces rápidas y accesibles con React y TypeScript para millones de usuarios.',
    location: 'Santiago, Chile',
    type: 'Full-time',
    salaryRange: '$3.200.000 – $4.500.000 CLP',
    department: 'Ingeniería',
    tags: ['React', 'TypeScript'],
  },
  {
    id: '2',
    title: 'Ingeniera/o Backend',
    description: 'Diseña APIs y servicios distribuidos en Node.js y PostgreSQL.',
    location: 'Remoto (LatAm)',
    type: 'Remote',
    salaryRange: 'USD 4.000 – 5.500',
    department: 'Ingeniería',
    tags: ['Node.js', 'PostgreSQL'],
  },
  {
    id: '3',
    title: 'Diseñador/a de Producto',
    description: 'Define flujos y prototipos junto a producto e ingeniería.',
    location: 'Buenos Aires, Argentina',
    type: 'Full-time',
    salaryRange: 'USD 3.000 – 4.200',
    department: 'Diseño',
    tags: ['Figma', 'UX'],
  },
  {
    id: '4',
    title: 'Ejecutiva/o de Ventas',
    description: 'Acompaña a clientes empresariales desde la demo hasta el cierre.',
    location: 'Ciudad de México',
    type: 'Contract',
    salaryRange: 'MXN 45.000 + comisiones',
    department: 'Ventas',
  },
]

export default function Demo() {
  return (
    <Career3
      eyebrow='Únete a nuestro equipo'
      heading='Posiciones abiertas'
      subheading='Buscamos personas curiosas que quieran construir con nosotros.'
      departments={['Ingeniería', 'Diseño', 'Ventas']}
      jobs={jobs}
      exploreLabel='Ver todas las posiciones'
      emptyMessage='No hay vacantes en este departamento por ahora.'
    />
  )
}
