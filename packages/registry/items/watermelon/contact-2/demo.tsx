import { Contact2 } from '@reg/watermelon/contact-2/contact-2'
import { MdMailOutline, MdPhone } from 'react-icons/md'

export default function Demo() {
  return (
    <Contact2
      badge='Contacto'
      heading='Hablemos de tu proyecto'
      description='Escríbenos y te responderemos en menos de 24 horas hábiles.'
      contactMethods={[
        { id: 'mail', icon: <MdMailOutline />, label: 'hola@empresa.cl' },
        { id: 'phone', icon: <MdPhone />, label: '+56 2 2345 6789' },
      ]}
      form={{
        topics: [
          { value: 'ventas', label: 'Ventas' },
          { value: 'soporte', label: 'Soporte' },
          { value: 'prensa', label: 'Prensa' },
        ],
        submitButtonText: 'Enviar mensaje',
        onSubmit: (e) => e.preventDefault(),
      }}
      footerText='Respetamos tu privacidad.'
    />
  )
}
