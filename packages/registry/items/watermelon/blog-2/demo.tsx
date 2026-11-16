import { Blog2 } from '@reg/watermelon/blog-2/blog-2'

export default function Demo() {
  return (
    <Blog2
      header={{
        heading: 'Lo último del blog',
        description: 'Ideas, guías y aprendizajes del equipo de producto para construir mejores experiencias.',
        ctaText: 'Ver todos los artículos',
        ctaHref: '#',
      }}
      posts={[
        {
          meta: 'Diseño · 5 min',
          title: 'Cómo diseñamos un sistema de componentes que escala',
          author: { name: 'Camila Rojas', role: 'Diseñadora de producto', avatar: 'https://i.pravatar.cc/80?img=47' },
          href: '#',
        },
        {
          meta: 'Ingeniería · 8 min',
          title: 'Migrar a React 19 sin romper producción',
          author: { name: 'Matías González', role: 'Ingeniero frontend', avatar: 'https://i.pravatar.cc/80?img=12' },
          href: '#',
        },
        {
          meta: 'Producto · 4 min',
          title: 'Lo que aprendimos al lanzar en cinco países',
          author: { name: 'Valentina Muñoz', role: 'Product manager', avatar: 'https://i.pravatar.cc/80?img=32' },
          href: '#',
        },
      ]}
    />
  )
}
