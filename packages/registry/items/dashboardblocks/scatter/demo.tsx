import {
  RiskLevelLabel,
  ScatterTooltipContent,
  describeCorrelation,
  fitLine,
  getRiskLevel,
  riskLevelConfig,
  scatterPalette,
  type RiskLevel,
  type ScatterPoint,
} from '@reg/dashboardblocks/scatter/scatter'

const niveles: RiskLevel[] = ['low', 'medium', 'high', 'critical']
const escala = [1, 2, 3, 4, 5]

// Inversión en marketing (miles de €) frente a nuevos clientes.
const puntos: ScatterPoint[] = [
  { x: 4, y: 38 },
  { x: 6, y: 52 },
  { x: 8, y: 61 },
  { x: 11, y: 79 },
  { x: 13, y: 84 },
  { x: 16, y: 102 },
]

export default function Demo() {
  const ajuste = fitLine(puntos)
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div className='flex flex-wrap gap-4'>
        {niveles.map((level) => (
          <RiskLevelLabel key={level} level={level} />
        ))}
      </div>
      <div className='flex flex-col gap-2'>
        <span className='text-sm font-medium'>Matriz de riesgos (probabilidad × impacto)</span>
        <div className='grid w-fit grid-cols-5 gap-1'>
          {[...escala].reverse().map((impact) =>
            escala.map((likelihood) => {
              const level = getRiskLevel(likelihood, impact)
              return (
                <span
                  key={`${impact}-${likelihood}`}
                  title={`Probabilidad ${likelihood}, impacto ${impact}`}
                  className={`flex size-10 items-center justify-center rounded-md text-xs font-medium tabular-nums ${riskLevelConfig[level].cell} ${riskLevelConfig[level].text}`}
                >
                  {likelihood * impact}
                </span>
              )
            }),
          )}
        </div>
      </div>
      <div className='flex flex-col gap-2'>
        <span className='text-sm font-medium'>Tooltip de dispersión</span>
        <div className='w-fit'>
          <ScatterTooltipContent
            color={scatterPalette[0]}
            title='Campaña de primavera'
            rows={[
              { label: 'Inversión', value: '11.000 €' },
              { label: 'Nuevos clientes', value: '79' },
              { label: 'Correlación', value: `${describeCorrelation(ajuste.r)} (r = ${ajuste.r.toFixed(2)})` },
            ]}
          />
        </div>
      </div>
    </div>
  )
}
