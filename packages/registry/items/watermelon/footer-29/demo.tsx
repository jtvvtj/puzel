import { Leaf } from 'lucide-react'
import { Footer29 } from './footer-29'

export default function Footer29Demo() {
  return (
    <Footer29
      logo={<Leaf className="size-6 text-emerald-700" />}
      brandName="Huerto Vivo"
      newsletterPlaceholder="Tu correo"
      newsletterButtonText="Suscribirme"
      linkGroups={[
        { title: 'Tienda', links: [{ label: 'Semillas', href: '#' }, { label: 'Herramientas', href: '#' }, { label: 'Ofertas', href: '#' }] },
        { title: 'Aprende', links: [{ label: 'Guías de cultivo', href: '#' }, { label: 'Calendario lunar', href: '#' }, { label: 'Blog', href: '#' }] },
        { title: 'Empresa', links: [{ label: 'Nosotros', href: '#' }, { label: 'Contacto', href: '#' }, { label: 'Trabaja con nosotros', href: '#' }] },
      ]}
    />
  )
}
