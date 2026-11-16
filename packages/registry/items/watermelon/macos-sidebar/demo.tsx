import { MacOSSidebar } from '@reg/watermelon/macos-sidebar/macos-sidebar';

export default function Demo() {
  return (
    <div className="w-[640px] max-w-full">
      <MacOSSidebar items={['Inicio', 'Documentos', 'Descargas', 'Proyectos', 'Papelera']}>
        <div className="py-4 text-neutral-700 dark:text-neutral-300">
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">Inicio</h3>
          <p className="mt-2 text-sm">Tienes 3 documentos recientes y 2 proyectos compartidos contigo esta semana.</p>
        </div>
      </MacOSSidebar>
    </div>
  );
}
