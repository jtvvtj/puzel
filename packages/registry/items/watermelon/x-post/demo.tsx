import { XPost } from '@reg/watermelon/x-post/x-post';

export default function Demo() {
  return (
    <div className="w-[520px] max-w-full">
      <XPost
        post={{
          id: 'post-demo-1',
          author: {
            name: 'Lucía Fernández',
            handle: 'luciadisena',
            avatarUrl: 'https://i.pravatar.cc/120?img=47',
            verified: true,
          },
          text: 'Acabamos de lanzar la nueva versión de nuestro sistema de diseño: modo oscuro, tokens de color y 40 componentes nuevos. ¡Gracias al equipo por meses de trabajo! 🚀',
          media: {
            type: 'image',
            url: 'https://images.unsplash.com/photo-1558655146-d09347e92766?w=900&q=80',
            alt: 'Bocetos de interfaz sobre un escritorio',
            aspectRatio: '16:9',
          },
          stats: { likes: 1284, isLiked: false },
          createdAt: '2026-11-14T10:30:00.000Z',
        }}
      />
    </div>
  );
}
