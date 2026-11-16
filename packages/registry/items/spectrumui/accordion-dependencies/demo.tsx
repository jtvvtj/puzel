import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@reg/spectrumui/accordion-dependencies/accordion-dependencies";

const preguntas = [
  {
    value: "envios",
    pregunta: "¿Cuánto tarda el envío?",
    respuesta:
      "Los pedidos salen de nuestro almacén en 24 horas hábiles y llegan en 2 a 5 días según tu ciudad.",
  },
  {
    value: "devoluciones",
    pregunta: "¿Puedo devolver un producto?",
    respuesta:
      "Sí. Tienes 30 días desde la entrega para solicitar la devolución sin costo desde tu cuenta.",
  },
  {
    value: "pagos",
    pregunta: "¿Qué medios de pago aceptan?",
    respuesta:
      "Tarjetas de crédito y débito, transferencia bancaria y pago en efectivo en puntos autorizados.",
  },
];

export default function AccordionDependenciesDemo() {
  return (
    <Accordion type="single" collapsible variant="card" defaultValue="envios" className="w-full max-w-lg">
      {preguntas.map((p) => (
        <AccordionItem key={p.value} value={p.value}>
          <AccordionTrigger>{p.pregunta}</AccordionTrigger>
          <AccordionContent>{p.respuesta}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
