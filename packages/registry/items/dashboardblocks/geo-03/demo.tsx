import { Geo3, geo3ExampleProps } from '@reg/dashboardblocks/geo-03/geo-03'

const nombres: Record<string, string> = {
  nyc: 'Nueva York',
  lon: 'Londres',
  mex: 'Ciudad de México',
  ber: 'Berlín',
  sin: 'Singapur',
  tyo: 'Tokio',
}

const locations = (geo3ExampleProps.locations ?? []).map((l) => ({
  ...l,
  name: nombres[l.id] ?? l.name,
}))

export default function Demo() {
  return (
    <div className='w-[680px] max-w-full'>
      <Geo3
        locations={locations}
        title='Usuarios activos'
        unit='usuarios activos'
        description='Nueva York tiene más usuarios activos en este momento, el 17% del total.'
      />
    </div>
  )
}
