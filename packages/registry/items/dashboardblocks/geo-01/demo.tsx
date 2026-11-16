import { Geo1, geo1ExampleProps } from '@reg/dashboardblocks/geo-01/geo-01'

export default function Demo() {
  return (
    <div className='w-[760px] max-w-full'>
      <Geo1
        {...geo1ExampleProps}
        title='Ingresos por estado'
        valueLabel='Ingresos'
        description='California, Nueva York y Texas concentran el 33% de los ingresos.'
      />
    </div>
  )
}
