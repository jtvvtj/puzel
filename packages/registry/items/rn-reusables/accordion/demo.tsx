import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@reg/rn-reusables/accordion/accordion'

const FAQ = [
  ['envio', '¿Cuánto demora el envío?', 'Los pedidos en Santiago llegan en 24 horas hábiles; en regiones, entre 2 y 4 días.'],
  ['cambios', '¿Puedo cambiar un producto?', 'Sí, tienes 30 días desde la entrega para solicitar un cambio sin costo.'],
  ['pago', '¿Qué medios de pago aceptan?', 'Tarjetas de crédito y débito, transferencia y billeteras digitales.'],
]

export default function AccordionDemo() {
  return (
    <Accordion defaultValue={['envio']} style={{ maxWidth: 380 }}>
      {FAQ.map(([v, q, a]) => (
        <AccordionItem key={v} value={v!}>
          <AccordionTrigger>{q}</AccordionTrigger>
          <AccordionContent>{a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
