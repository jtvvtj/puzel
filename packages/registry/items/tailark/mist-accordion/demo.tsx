import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from './accordion'

const FAQ = [
  { q: '¿Puedo cancelar en cualquier momento?', a: 'Sí. Puedes cancelar tu suscripción desde el panel y no se te cobrará el siguiente periodo.' },
  { q: '¿Ofrecéis prueba gratuita?', a: 'Todos los planes incluyen 14 días de prueba sin tarjeta de crédito.' },
  { q: '¿Cómo funciona la facturación por equipos?', a: 'Pagas por asiento activo; añadir o quitar miembros se prorratea automáticamente.' },
]

export default function Demo() {
  return (
    <div className="w-full max-w-lg p-6">
      <Accordion type="single" collapsible defaultValue="0">
        {FAQ.map((f, i) => (
          <AccordionItem key={i} value={String(i)}>
            <AccordionTrigger>{f.q}</AccordionTrigger>
            <AccordionContent>{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
