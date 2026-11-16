import { Contact5 } from '@reg/watermelon/contact-5/contact-5'
import { MdMailOutline, MdPhone, MdLocationOn } from 'react-icons/md'

export default function Demo() {
  return (
    <Contact5
      badge='Contacto'
      heading='Estamos para ayudarte'
      description='Elige el canal que prefieras y nuestro equipo te atenderá.'
      contactMethods={[
        { id: 'mail', icon: MdMailOutline, title: 'Correo', description: 'Respondemos en menos de 24 h.', details: 'soporte@empresa.cl' },
        { id: 'phone', icon: MdPhone, title: 'Teléfono', description: 'Lunes a viernes, 9:00 a 18:00.', details: '+56 2 2345 6789' },
        { id: 'office', icon: MdLocationOn, title: 'Oficina', description: 'Visítanos con cita previa.', details: 'Av. Providencia 1234, Santiago' },
      ]}
      footerText='¿Prefieres agendar una llamada? Escríbenos.'
    />
  )
}
