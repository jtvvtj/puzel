import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from './accordion';

export function AccordionBasic() {
  return (
    <Accordion className='flex w-full flex-col divide-y divide-zinc-200 dark:divide-zinc-700'>
      <AccordionItem value='getting-started'>
        <AccordionTrigger className='w-full py-0.5 text-left text-zinc-950 dark:text-zinc-50'>
          Primeros pasos
        </AccordionTrigger>
        <AccordionContent>
          <p className='text-zinc-500 dark:text-zinc-400'>
            Descubre los conceptos fundamentales de Motion-Primitives. Esta sección te guía por la instalación y muestra cómo integrar estos componentes en tus proyectos. Aprende las funciones principales y cómo armar tu primera animación.
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value='animation-properties'>
        <AccordionTrigger className='w-full py-0.5 text-left text-zinc-950 dark:text-zinc-50'>
          Propiedades de animación
        </AccordionTrigger>
        <AccordionContent>
          <p className='text-zinc-500 dark:text-zinc-400'>
            Explora todas las propiedades de animación de Motion-Primitives. Entiende cómo manejar tiempos, curvas y retrasos para lograr animaciones fluidas y dinámicas, y cómo adaptarlas al estilo de tus aplicaciones web.
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value='advanced-usage'>
        <AccordionTrigger className='w-full py-0.5 text-left text-zinc-950 dark:text-zinc-50'>
          Uso avanzado
        </AccordionTrigger>
        <AccordionContent>
          <p className='text-zinc-500 dark:text-zinc-400'>
            Profundiza en técnicas avanzadas de Motion-Primitives: encadenar animaciones, crear secuencias complejas y usar sensores de movimiento para animaciones interactivas que mejoren la experiencia de uso.
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value='community-and-support'>
        <AccordionTrigger className='w-full py-0.5 text-left text-zinc-950 dark:text-zinc-50'>
          Comunidad y soporte
        </AccordionTrigger>
        <AccordionContent>
          <p className='text-zinc-500 dark:text-zinc-400'>
            Participa en la comunidad de Motion-Primitives para conseguir ayuda e ideas: únete a las conversaciones, contribuye al proyecto y aprovecha el conocimiento compartido, las próximas novedades y las buenas prácticas.
          </p>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export default AccordionBasic
