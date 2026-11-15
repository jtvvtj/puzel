import { Blog3 } from "@reg/watermelon/blog-3/blog-3";

export default function Demo() {
  return (
    <Blog3
      header={{
        badge: "Recursos",
        heading: "Lo último de nuestro blog",
        description:
          "Historias, tutoriales y reflexiones para equipos que construyen productos digitales.",
      }}
      posts={[
        {
          image:
            "https://images.unsplash.com/photo-1558655146-d09347e92766?w=600&q=80",
          imageAlt: "Bocetos de interfaz sobre un escritorio",
          readingTime: "6 min de lectura",
          title: "Del boceto al prototipo en una tarde",
          description:
            "Un flujo de trabajo práctico para validar ideas rápido sin perder calidad visual.",
          cardCtaLabel: "Leer artículo",
          href: "#",
        },
        {
          image:
            "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&q=80",
          imageAlt: "Código en la pantalla de un portátil",
          readingTime: "8 min de lectura",
          title: "Componentes accesibles desde el primer commit",
          description:
            "Patrones y verificaciones que integramos en nuestra librería para que nadie quede fuera.",
          cardCtaLabel: "Leer artículo",
          href: "#",
        },
      ]}
      footer={{ ctaText: "Explorar todo el blog", ctaHref: "#" }}
    />
  );
}
