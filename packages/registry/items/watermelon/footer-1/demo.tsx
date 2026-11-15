import { Leaf } from 'lucide-react';
import { Footer1 } from '@reg/watermelon/footer-1/footer-1';

export default function Demo() {
  return (
    <Footer1
      logo={<Leaf className="size-6" />}
      brandName="Verdea"
      newsletterTitle="Suscríbete a nuestro boletín"
      newsletterDescription="Novedades del producto, guías y ofertas una vez al mes. Sin spam."
      newsletterPlaceholder="Tu correo electrónico"
      newsletterButtonText="Suscribirme"
      linkGroups={[
        {
          title: 'Producto',
          links: [
            { label: 'Funciones', href: '#' },
            { label: 'Precios', href: '#' },
            { label: 'Integraciones', href: '#' },
          ],
        },
        {
          title: 'Empresa',
          links: [
            { label: 'Sobre nosotros', href: '#' },
            { label: 'Empleo', href: '#' },
            { label: 'Blog', href: '#' },
          ],
        },
        {
          title: 'Soporte',
          links: [
            { label: 'Centro de ayuda', href: '#' },
            { label: 'Contacto', href: '#' },
            { label: 'Privacidad', href: '#' },
          ],
        },
      ]}
      copyright="© 2026 Verdea. Todos los derechos reservados."
    />
  );
}
