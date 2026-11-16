import { ScrollIsland, type Topic } from '@reg/watermelon/scroll-island/scroll-island';

const topics: Topic[] = [
  { id: 'introduccion', title: 'Introducción', content: 'Este documento describe cómo nuestro equipo diseña, construye y publica componentes de interfaz. La idea es que cualquier persona pueda sumarse y entender rápidamente las decisiones que tomamos y por qué.' },
  { id: 'principios', title: 'Principios de diseño', content: 'Priorizamos la claridad por sobre la ornamentación, la accesibilidad desde el primer boceto y la consistencia entre plataformas. Cada componente debe funcionar con teclado, lector de pantalla y en modo oscuro.' },
  { id: 'tokens', title: 'Tokens y temas', content: 'Los colores, tipografías y espaciados se definen como tokens. Así podemos cambiar la identidad visual de un producto completo modificando un solo archivo, sin tocar la lógica de los componentes.' },
  { id: 'revision', title: 'Proceso de revisión', content: 'Toda propuesta pasa por una revisión de diseño y otra de código. Usamos capturas automáticas para detectar regresiones visuales antes de que lleguen a producción.' },
  { id: 'publicacion', title: 'Publicación', content: 'Las versiones se publican cada dos semanas con notas de cambio en español. Los cambios incompatibles se anuncian con un ciclo de anticipación y una guía de migración.' },
];

export default function Demo() {
  return (
    <div className="w-full">
      <ScrollIsland topics={topics} />
    </div>
  );
}
