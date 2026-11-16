import { DataTable, type Column } from '@reg/watermelon/data-table/data-table';

type Pedido = {
  id: string;
  cliente: string;
  estado: string;
  total: number;
  variacion: number;
  fecha: string;
};

const columns: Column<Pedido>[] = [
  { key: 'id', label: 'Pedido', priority: 'primary' },
  { key: 'cliente', label: 'Cliente', priority: 'primary' },
  {
    key: 'estado',
    label: 'Estado',
    format: {
      kind: 'status',
      statusMap: {
        pagado: { tone: 'success', label: 'Pagado' },
        pendiente: { tone: 'warning', label: 'Pendiente' },
        reembolsado: { tone: 'danger', label: 'Reembolsado' },
      },
    },
  },
  { key: 'total', label: 'Total', align: 'right', format: { kind: 'currency', currency: 'EUR' } },
  { key: 'variacion', label: 'Var.', align: 'right', format: { kind: 'delta', decimals: 1, showSign: true } },
  { key: 'fecha', label: 'Fecha', format: { kind: 'date', dateFormat: 'short' } },
];

const data: Pedido[] = [
  { id: 'PED-1042', cliente: 'Lucía Fernández', estado: 'pagado', total: 249.9, variacion: 12.4, fecha: '2026-11-10' },
  { id: 'PED-1043', cliente: 'Martín Rojas', estado: 'pendiente', total: 89.5, variacion: -3.2, fecha: '2026-11-11' },
  { id: 'PED-1044', cliente: 'Sofía Martínez', estado: 'pagado', total: 512, variacion: 8.1, fecha: '2026-11-12' },
  { id: 'PED-1045', cliente: 'Diego Herrera', estado: 'reembolsado', total: 34.99, variacion: -15.6, fecha: '2026-11-13' },
  { id: 'PED-1046', cliente: 'Ana López', estado: 'pagado', total: 178.25, variacion: 4.7, fecha: '2026-11-14' },
];

export default function Demo() {
  return (
    <div className="w-[720px] max-w-full">
      <DataTable<Pedido>
        id="tabla-pedidos-demo"
        columns={columns}
        data={data}
        rowIdKey="id"
        locale="es-ES"
        emptyMessage="No hay pedidos"
        defaultSort={{ by: 'fecha', direction: 'desc' }}
      />
    </div>
  );
}
