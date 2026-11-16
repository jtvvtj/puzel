import { useMemo, useState } from 'react'
import { DataTable } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

type Fila = { id: number; producto: string; unidades: number; precio: number }

const DATOS: Fila[] = [
  { id: 1, producto: 'Café de grano 500 g', unidades: 42, precio: 8990 },
  { id: 2, producto: 'Té verde (20 bolsitas)', unidades: 18, precio: 3490 },
  { id: 3, producto: 'Galletas de avena', unidades: 65, precio: 2290 },
  { id: 4, producto: 'Miel de ulmo 250 g', unidades: 9, precio: 6990 },
  { id: 5, producto: 'Mermelada de frambuesa', unidades: 27, precio: 3990 },
  { id: 6, producto: 'Chocolate 70 % cacao', unidades: 33, precio: 2890 },
  { id: 7, producto: 'Granola artesanal', unidades: 21, precio: 5490 },
]

const clp = (n: number) => `$${n.toLocaleString('es-CL')}`

export type PaperDataTableProps = {
  rowsPerPage?: number
}

/** DataTable de React Native Paper con orden por columna y paginación. */
export function PaperDataTable({ rowsPerPage = 4 }: PaperDataTableProps) {
  const [page, setPage] = useState(0)
  const [perPage, setPerPage] = useState(rowsPerPage)
  const [desc, setDesc] = useState(true)
  const rows = useMemo(() => [...DATOS].sort((a, b) => (desc ? b.unidades - a.unidades : a.unidades - b.unidades)), [desc])
  const from = page * perPage
  const to = Math.min(from + perPage, rows.length)
  return (
    <PaperRoot surface style={{ borderRadius: 12 }}>
      <DataTable>
        <DataTable.Header>
          <DataTable.Title style={{ flex: 2 }}>Producto</DataTable.Title>
          <DataTable.Title numeric sortDirection={desc ? 'descending' : 'ascending'} onPress={() => setDesc((d) => !d)}>
            Unidades
          </DataTable.Title>
          <DataTable.Title numeric>Precio</DataTable.Title>
        </DataTable.Header>
        {rows.slice(from, to).map((r) => (
          <DataTable.Row key={r.id}>
            <DataTable.Cell style={{ flex: 2 }}>{r.producto}</DataTable.Cell>
            <DataTable.Cell numeric>{r.unidades}</DataTable.Cell>
            <DataTable.Cell numeric>{clp(r.precio)}</DataTable.Cell>
          </DataTable.Row>
        ))}
        <DataTable.Pagination
          page={page}
          numberOfPages={Math.ceil(rows.length / perPage)}
          onPageChange={setPage}
          label={`${from + 1}–${to} de ${rows.length}`}
          numberOfItemsPerPageList={[3, 4, 7]}
          numberOfItemsPerPage={perPage}
          onItemsPerPageChange={(n: number) => {
            setPerPage(n)
            setPage(0)
          }}
          showFastPaginationControls
          selectPageDropdownLabel="Filas por página"
        />
      </DataTable>
    </PaperRoot>
  )
}
