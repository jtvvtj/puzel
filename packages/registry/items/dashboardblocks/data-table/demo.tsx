import {
  createDataTableColumnHelper,
  createDataTableSelectColumn,
  DataTableContent,
  DataTableFacetFilter,
  type DataTableFacetOption,
  DataTablePagination,
  DataTableReset,
  DataTableSearch,
  DataTableSelectionBar,
  DataTableViewOptions,
  useDataTable,
} from '@reg/dashboardblocks/data-table/data-table'
import { formatCurrency } from '@reg/dashboardblocks/data-table/format'
import {
  StatusLabel,
  type StatusTone,
} from '@reg/dashboardblocks/status-label/status-label'
import { Button } from '@reg/shadcn/button/button'

type Plan = 'Gratis' | 'Pro' | 'Equipo' | 'Empresa'
type Estado = 'activo' | 'prueba' | 'impagado' | 'baja'

interface Cliente {
  id: string
  empresa: string
  email: string
  plan: Plan
  estado: Estado
  usuarios: number
  mrr: number
  alta: string
}

const ESTADOS: Record<Estado, { label: string; tone: StatusTone }> = {
  activo: { label: 'Activo', tone: 'good' },
  prueba: { label: 'En prueba', tone: 'info' },
  impagado: { label: 'Impagado', tone: 'bad' },
  baja: { label: 'Baja', tone: 'neutral' },
}

const ESTADO_OPTIONS: DataTableFacetOption[] = (
  ['activo', 'prueba', 'impagado', 'baja'] as const
).map((estado) => ({ label: ESTADOS[estado].label, value: estado }))

const PLAN_OPTIONS: DataTableFacetOption[] = (
  ['Gratis', 'Pro', 'Equipo', 'Empresa'] as const
).map((plan) => ({ label: plan, value: plan }))

const clientes: Cliente[] = [
  { id: 'cli_01', empresa: 'Lumen Estudio', email: 'hola@lumen.es', plan: 'Equipo', estado: 'activo', usuarios: 14, mrr: 336, alta: '12 ene 2026' },
  { id: 'cli_02', empresa: 'Ferretería Ortega', email: 'admin@ortega.es', plan: 'Pro', estado: 'activo', usuarios: 3, mrr: 36, alta: '3 feb 2026' },
  { id: 'cli_03', empresa: 'Clínica Dental Sol', email: 'gestion@dentalsol.es', plan: 'Empresa', estado: 'impagado', usuarios: 28, mrr: 1_260, alta: '19 sept 2025' },
  { id: 'cli_04', empresa: 'Viveros del Norte', email: 'info@viverosnorte.es', plan: 'Gratis', estado: 'prueba', usuarios: 2, mrr: 0, alta: '8 mar 2026' },
  { id: 'cli_05', empresa: 'Bodegas Arnau', email: 'contacto@arnau.cat', plan: 'Equipo', estado: 'activo', usuarios: 9, mrr: 216, alta: '27 nov 2025' },
  { id: 'cli_06', empresa: 'Academia Delta', email: 'secretaria@delta.edu.es', plan: 'Pro', estado: 'baja', usuarios: 5, mrr: 0, alta: '14 jun 2025' },
  { id: 'cli_07', empresa: 'Taller Mecánico Ruiz', email: 'ruiz@tallerruiz.es', plan: 'Pro', estado: 'activo', usuarios: 4, mrr: 48, alta: '2 oct 2025' },
  { id: 'cli_08', empresa: 'Hotel Mirador', email: 'reservas@mirador.es', plan: 'Empresa', estado: 'activo', usuarios: 41, mrr: 1_845, alta: '21 abr 2025' },
  { id: 'cli_09', empresa: 'Panadería Lucía', email: 'lucia@panaderialucia.es', plan: 'Gratis', estado: 'activo', usuarios: 1, mrr: 0, alta: '5 mar 2026' },
  { id: 'cli_10', empresa: 'Arquitectura Vega', email: 'estudio@vega.es', plan: 'Equipo', estado: 'prueba', usuarios: 7, mrr: 0, alta: '10 mar 2026' },
  { id: 'cli_11', empresa: 'Logística Tajo', email: 'ops@tajo.es', plan: 'Empresa', estado: 'activo', usuarios: 33, mrr: 1_485, alta: '30 ago 2025' },
  { id: 'cli_12', empresa: 'Café Central', email: 'cafe@central.es', plan: 'Pro', estado: 'impagado', usuarios: 2, mrr: 24, alta: '16 dic 2025' },
]

const eur = (value: number) => formatCurrency(value, { currency: 'EUR' })

const columnHelper = createDataTableColumnHelper<Cliente>()

const columns = columnHelper.columns([
  createDataTableSelectColumn<Cliente>({ getRowLabel: (row) => row.empresa }),
  columnHelper.accessor('empresa', {
    cell: ({ row }) => (
      <>
        <span className='block truncate'>{row.original.empresa}</span>
        <span className='text-muted-foreground block truncate text-xs font-normal'>
          {row.original.email}
        </span>
      </>
    ),
    enableHiding: false,
    header: 'Cliente',
    meta: { primary: true, truncate: true },
  }),
  columnHelper.accessor('estado', {
    cell: ({ getValue }) => {
      const estado = ESTADOS[getValue()]
      return <StatusLabel tone={estado.tone}>{estado.label}</StatusLabel>
    },
    enableGlobalFilter: false,
    enableSorting: false,
    header: 'Estado',
    meta: { cellClassName: 'whitespace-nowrap' },
  }),
  columnHelper.accessor('plan', {
    header: 'Plan',
    meta: { cellClassName: 'whitespace-nowrap' },
  }),
  columnHelper.accessor('usuarios', {
    enableGlobalFilter: false,
    header: 'Usuarios',
    meta: { align: 'end' },
  }),
  columnHelper.accessor('mrr', {
    cell: ({ getValue }) => eur(getValue()),
    enableGlobalFilter: false,
    header: 'MRR',
    meta: { align: 'end' },
  }),
  columnHelper.accessor('alta', {
    enableGlobalFilter: false,
    enableSorting: false,
    header: 'Alta',
    meta: { align: 'end', cellClassName: 'whitespace-nowrap' },
  }),
])

export default function Demo() {
  const table = useDataTable({
    columns,
    data: clientes,
    getRowId: (row) => row.id,
    initialState: { sorting: [{ desc: true, id: 'mrr' }] },
    pageSize: 6,
  })
  const selected = table.getSelectedRowModel().rows.length

  return (
    <section className='@container/data-table flex w-full max-w-4xl flex-col gap-3 p-6'>
      <header className='flex flex-col gap-0.5'>
        <h2 className='font-semibold tracking-tight'>Clientes</h2>
        <p className='text-muted-foreground text-sm'>
          {clientes.length} cuentas, {eur(clientes.reduce((sum, row) => sum + row.mrr, 0))} al
          mes.
        </p>
      </header>
      <div className='flex min-h-9 flex-wrap items-center gap-2'>
        {selected > 0 ? (
          <DataTableSelectionBar className='w-full' table={table}>
            <Button variant='outline' size='sm'>
              Exportar
            </Button>
          </DataTableSelectionBar>
        ) : (
          <>
            <DataTableSearch table={table} placeholder='Buscar clientes' />
            <DataTableFacetFilter table={table} columnId='estado' options={ESTADO_OPTIONS} />
            <DataTableFacetFilter table={table} columnId='plan' options={PLAN_OPTIONS} />
            <DataTableReset table={table} />
            <div className='ml-auto flex items-center gap-2'>
              <DataTableViewOptions table={table} />
            </div>
          </>
        )}
      </div>
      <DataTableContent caption='Clientes por ingresos mensuales' table={table} />
      <DataTablePagination className='border-t pt-3' table={table} />
    </section>
  )
}
