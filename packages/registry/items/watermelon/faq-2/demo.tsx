import { FAQ2 } from '@reg/watermelon/faq-2/faq-2'
import { MdLocalShipping, MdPayment, MdReplay } from 'react-icons/md'

export default function Demo() {
  return (
    <FAQ2
      badge='Centro de ayuda'
      title='Preguntas frecuentes'
      subtitle='Elige una categoría para ver las respuestas.'
      contactLabel='¿Necesitas más ayuda?'
      contactEmail='soporte@empresa.cl'
      categories={[
        {
          id: 'envios',
          label: 'Envíos',
          icon: <MdLocalShipping />,
          items: [
            { question: '¿Cuánto demora el envío?', answer: 'En Santiago 24 a 48 horas hábiles; a regiones entre 3 y 5 días hábiles.' },
            { question: '¿Cuánto cuesta el despacho?', answer: 'El despacho es gratis sobre $49.990; bajo ese monto cuesta $3.990.' },
          ],
        },
        {
          id: 'pagos',
          label: 'Pagos',
          icon: <MdPayment />,
          items: [
            { question: '¿Qué medios de pago aceptan?', answer: 'Tarjetas de crédito y débito, transferencia y hasta 6 cuotas sin interés.' },
            { question: '¿Emiten factura?', answer: 'Sí, ingresa el RUT de tu empresa al finalizar la compra.' },
          ],
        },
        {
          id: 'devoluciones',
          label: 'Devoluciones',
          icon: <MdReplay />,
          items: [
            { question: '¿Puedo devolver un producto?', answer: 'Tienes 30 días desde la recepción para devolverlo sin costo.' },
          ],
        },
      ]}
    />
  )
}
