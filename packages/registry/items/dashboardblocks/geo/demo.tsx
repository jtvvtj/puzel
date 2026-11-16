import { DotMap, DotMapLegend, type DotMapMarker } from '@reg/dashboardblocks/geo/geo'

const oficinas: DotMapMarker[] = [
  { country: 'CL', id: 'scl', lat: -33.45, lon: -70.67, name: 'Santiago', value: 4_820 },
  { country: 'AR', id: 'bue', lat: -34.6, lon: -58.38, name: 'Buenos Aires', value: 2_310 },
  { country: 'PE', id: 'lim', lat: -12.05, lon: -77.04, name: 'Lima', value: 1_460 },
  { country: 'CO', id: 'bog', lat: 4.71, lon: -74.07, name: 'Bogotá', value: 1_780 },
  { country: 'MX', id: 'mex', lat: 19.43, lon: -99.13, name: 'Ciudad de México', value: 3_150 },
  { country: 'US', id: 'mia', lat: 25.76, lon: -80.19, name: 'Miami', value: 1_240 },
  { country: 'ES', id: 'mad', lat: 40.42, lon: -3.7, name: 'Madrid', value: 2_060 },
  { country: 'BR', id: 'gru', lat: -23.55, lon: -46.63, name: 'São Paulo', value: 2_690 },
  { country: 'DE', id: 'ber', lat: 52.52, lon: 13.4, name: 'Berlín', value: 870 },
  { country: 'JP', id: 'tyo', lat: 35.68, lon: 139.69, name: 'Tokio', value: 640 },
]

const max = Math.max(...oficinas.map((o) => o.value))
const total = oficinas.reduce((s, o) => s + o.value, 0)

export default function Demo() {
  return (
    <div className='w-[640px] max-w-full'>
      <DotMap
        describe={(m) =>
          `${m.name}: ${m.value.toLocaleString('es-CL')} visitas, ${Math.round((m.value / total) * 100)}%`
        }
        footer={<DotMapLegend max={max} />}
        label='Visitas por ciudad'
        labelLargest
        markers={oficinas}
        max={max}
        nameHeader='Ciudad'
        showShare
        valueHeader='Visitas'
      />
    </div>
  )
}
