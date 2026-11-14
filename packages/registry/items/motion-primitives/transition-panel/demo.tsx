'use client';
import React, { useState } from 'react';
import { TransitionPanel } from './transition-panel';

export function TabsTransitionPanel() {
  const [activeIndex, setActiveIndex] = useState(0);

  const ITEMS = [
    {
      title: 'Aesthetics',
      subtitle: 'Afinar la armonía visual',
      content:
        'Explora los principios estéticos del movimiento que hacen más atractivas las interfaces. Aprende a equilibrar tiempos, curvas y flujo para lograr experiencias sin fricción.',
    },
    {
      title: 'Art',
      subtitle: 'Narrativa y expresión',
      content:
        'Descubre cómo usar el movimiento como herramienta artística para contar historias y despertar emociones, haciendo las interacciones digitales más humanas y expresivas.',
    },
    {
      title: 'Technique',
      subtitle: 'Dominar las herramientas de movimiento',
      content:
        'Domina técnicas avanzadas como animaciones basadas en física, transformaciones 3D y secuencias complejas para llevar tu diseño e implementación a otro nivel.',
    },
  ];

  return (
    <div>
      <div className='mb-4 flex space-x-2'>
        {ITEMS.map((item, index) => (
          <button
            key={index}
            onClick={() => setActiveIndex(index)}
            className={`rounded-md px-3 py-1 text-sm font-medium ${
              activeIndex === index
                ? 'bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400'
            }`}
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className='overflow-hidden border-t border-zinc-200 dark:border-zinc-700'>
        <TransitionPanel
          activeIndex={activeIndex}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
          variants={{
            enter: { opacity: 0, y: -50, filter: 'blur(4px)' },
            center: { opacity: 1, y: 0, filter: 'blur(0px)' },
            exit: { opacity: 0, y: 50, filter: 'blur(4px)' },
          }}
        >
          {ITEMS.map((item, index) => (
            <div key={index} className='py-2'>
              <h3 className='mb-2 font-medium text-zinc-800 dark:text-zinc-100'>
                {item.subtitle}
              </h3>
              <p className='text-zinc-600 dark:text-zinc-400'>{item.content}</p>
            </div>
          ))}
        </TransitionPanel>
      </div>
    </div>
  );
}

export default TabsTransitionPanel
