import { FAQ3 } from '@reg/watermelon/faq-3/faq-3'

export default function Demo() {
  return (
    <FAQ3
      badge='FAQ'
      heading='Preguntas frecuentes'
      subheading='Respuestas rápidas a las dudas más comunes de nuestros clientes.'
      items={[
  { id: 'envio', question: '¿Cuánto demora el envío?', answer: 'Los pedidos dentro de Santiago llegan en 24 a 48 horas hábiles. A regiones, entre 3 y 5 días hábiles.' },
  { id: 'pago', question: '¿Qué medios de pago aceptan?', answer: 'Aceptamos tarjetas de crédito y débito, transferencia bancaria y pago en hasta 6 cuotas sin interés.' },
  { id: 'devolucion', question: '¿Puedo devolver un producto?', answer: 'Sí, tienes 30 días desde la recepción para solicitar una devolución sin costo.' },
  { id: 'factura', question: '¿Emiten factura?', answer: 'Sí, puedes solicitar factura electrónica ingresando el RUT de tu empresa al finalizar la compra.' },
].map(({ question, answer }) => ({ question, answer }))}
    />
  )
}
