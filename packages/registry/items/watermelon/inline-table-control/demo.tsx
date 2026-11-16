import { InlineTableControl, type TableItem } from '@reg/watermelon/inline-table-control/inline-table-control';

const data: TableItem[] = [
  { id: '1', expense: 'Arriendo oficina', method: 'Transferencia', amount: '$850.000' },
  { id: '2', expense: 'Licencias de software', method: 'Tarjeta de crédito', amount: '$124.990' },
  { id: '3', expense: 'Almuerzo de equipo', method: 'Tarjeta de débito', amount: '$68.400' },
  { id: '4', expense: 'Servicio de internet', method: 'PAC', amount: '$39.990' },
];

export default function Demo() {
  return (
    <div className="w-[560px] max-w-full">
      <InlineTableControl data={data} />
    </div>
  );
}
