import { Blog1 } from "@reg/watermelon/blog-1/blog-1";

export default function Demo() {
  return (
    <Blog1
      header={{
        badge: "Blog",
        heading: "Ideas, guías y novedades del equipo",
        description:
          "Artículos sobre diseño de producto, ingeniería y cómo construimos herramientas que la gente disfruta usar.",
        ctaText: "Ver todos los artículos",
        ctaHref: "#",
      }}
      posts={[
        {
          date: "12 nov 2026",
          title: "Cómo rediseñamos el onboarding y duplicamos la activación",
          author: { name: "Lucía Fernández", role: "Diseñadora de producto" },
          href: "#",
        },
        {
          date: "3 nov 2026",
          title: "Migrar a React 19 sin detener el equipo: lecciones aprendidas",
          author: { name: "Martín Rojas", role: "Ingeniero frontend" },
          href: "#",
        },
        {
          date: "28 oct 2026",
          title: "Sistemas de diseño que escalan: tokens, temas y documentación",
          author: { name: "Valeria Gómez", role: "Líder de diseño" },
          href: "#",
        },
      ]}
    />
  );
}
