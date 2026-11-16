import {
  Barcode,
  DocumentBrand,
  DocumentFooter,
  DocumentHeader,
  DocumentHeadline,
  DocumentLayout,
  DocumentMeta,
  DocumentPage,
  DocumentParties,
  DocumentSection,
  DocumentSummary,
  DocumentToolbar,
  DocumentTotals,
  LineItemsTable,
  PrintButton,
  formatDocumentAmount,
  getDocumentTotals,
  getTotalRows,
  type DocumentLine,
  type DocumentMetaItem,
  type DocumentParty,
} from '@reg/dashboardblocks/invoice/invoice'

const currency = 'EUR'

const lines: DocumentLine[] = [
  {
    id: 'l1',
    description: 'Plan Equipo — marzo 2026',
    detail: '12 usuarios',
    quantity: 12,
    unit: 'usuarios',
    unitPrice: 24,
    sku: 'PLAN-EQ',
  },
  {
    id: 'l2',
    description: 'Almacenamiento adicional',
    quantity: 2,
    unit: 'TB',
    unitPrice: 39.5,
  },
  {
    id: 'l3',
    description: 'Sesión de formación online',
    detail: '2 horas',
    quantity: 1,
    unitPrice: 180,
  },
]

const amounts = getDocumentTotals(lines, {
  currency,
  discountRate: 0.1,
  taxRate: 0.21,
  paid: 150,
})

const rows = getTotalRows(amounts, {
  discount: 'Descuento anual (10%)',
  due: 'Pendiente de pago',
  paid: 'Importe pagado',
  tax: 'IVA',
  total: 'Total',
})

const meta: DocumentMetaItem[] = [
  { label: 'Fecha de emisión', value: '12 mar 2026' },
  { label: 'Vencimiento', value: '11 abr 2026', note: 'en 30 días' },
  { label: 'Periodo', value: '1–31 mar 2026' },
  { label: 'Forma de pago', value: 'Transferencia' },
]

const parties: DocumentParty[] = [
  {
    label: 'Emisor',
    name: 'Nubeplan Software S.L.',
    lines: ['Calle de Alcalá 145, 3.º', '28009 Madrid', 'CIF B87654321'],
  },
  {
    label: 'Facturar a',
    name: 'Lumen Estudio S.L.',
    lines: ['Passeig de Gràcia 52', '08007 Barcelona', 'CIF B12345678'],
  },
]

const invoiceNumber = 'FAC-2026-0142'

export default function Demo() {
  return (
    <div className='w-full p-6'>
      <DocumentLayout>
        <DocumentToolbar description='Factura enviada a facturacion@lumen.es'>
          <PrintButton onPrint={() => undefined}>Imprimir</PrintButton>
        </DocumentToolbar>
        <DocumentPage aria-label={`Factura ${invoiceNumber}`}>
          <DocumentHeader
            brand={<DocumentBrand name='Nubeplan' detail='nubeplan.es' />}
            number={invoiceNumber}
            title='Factura'
          />
          <DocumentSummary>
            <DocumentHeadline
              label='Pendiente de pago'
              value={formatDocumentAmount(amounts.balanceDue, currency)}
            >
              Vence el 11 de abril de 2026. Ya se han abonado{' '}
              {formatDocumentAmount(amounts.paid, currency)}.
            </DocumentHeadline>
            <DocumentMeta items={meta} />
          </DocumentSummary>
          <DocumentParties parties={parties} />
          <LineItemsTable caption='Conceptos facturados' currency={currency} lines={lines} />
          <DocumentTotals currency={currency} rows={rows} />
          <DocumentSection title='Notas'>
            <p className='text-muted-foreground'>
              Indica el número de factura en el concepto de la transferencia. IBAN ES91 2100
              0418 4502 0005 1332.
            </p>
          </DocumentSection>
          <Barcode value={invoiceNumber} />
          <DocumentFooter
            parts={['Nubeplan Software S.L.', 'CIF B87654321', 'Inscrita en el R.M. de Madrid']}
          />
        </DocumentPage>
      </DocumentLayout>
    </div>
  )
}
