import { OptionList } from '@reg/watermelon/option-list/option-list';

export default function Demo() {
  return (
    <div className="w-[420px] max-w-full">
      <OptionList
        id="opciones-despliegue-demo"
        selectionMode="single"
        defaultValue="produccion"
        options={[
          { id: 'desarrollo', label: 'Desarrollo', description: 'Entorno local para pruebas rápidas.' },
          { id: 'staging', label: 'Staging', description: 'Réplica de producción para validar cambios.' },
          { id: 'produccion', label: 'Producción', description: 'Visible para todos los usuarios.' },
        ]}
      />
    </div>
  );
}
