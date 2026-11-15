import { Globe, Mail, Rss, AtSign, Sparkles } from 'lucide-react';
import { Footer2 } from '@reg/watermelon/footer-2/footer-2';

export default function Demo() {
  return (
    <Footer2
      logo={<Sparkles className="size-5" />}
      brandName="Lumen"
      tagline="Herramientas sencillas para equipos creativos que quieren avanzar más rápido."
      socialText="Síguenos"
      socialLinks={[
        { icon: <Globe className="size-4" />, href: '#', label: 'Sitio web' },
        { icon: <AtSign className="size-4" />, href: '#', label: 'Redes sociales' },
        { icon: <Rss className="size-4" />, href: '#', label: 'Blog' },
        { icon: <Mail className="size-4" />, href: '#', label: 'Correo' },
      ]}
      linkGroups={[
        {
          title: 'Producto',
          links: [
            { label: 'Funciones', href: '#' },
            { label: 'Precios', href: '#' },
            { label: 'Novedades', href: '#' },
          ],
        },
        {
          title: 'Recursos',
          links: [
            { label: 'Documentación', href: '#' },
            { label: 'Guías', href: '#' },
            { label: 'Comunidad', href: '#' },
          ],
        },
      ]}
      newsletterTitle="Mantente al día"
      newsletterSubtitle="Recibe las últimas noticias en tu bandeja de entrada."
      newsletterPlaceholder="Tu correo electrónico"
      newsletterButtonText="Suscribirme"
      copyright="© 2026 Lumen. Todos los derechos reservados."
    />
  );
}
