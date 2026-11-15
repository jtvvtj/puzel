import { useState } from 'react'
import { MultiStepForm, useMultiStepForm } from '@reg/boldkit/multi-step-form/multi-step-form'
import { Input } from '@reg/boldkit/input/input'
import { Button } from '@reg/boldkit/button/button'

type Valores = { nombre: string; email: string; empresa: string }

const steps = [
  {
    id: 'cuenta',
    validate: (v: Valores) => {
      const e: Record<string, string> = {}
      if (!v.nombre.trim()) e.nombre = 'Escribe tu nombre'
      if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = 'Email no válido'
      return Object.keys(e).length ? e : null
    },
  },
  { id: 'empresa', validate: (v: Valores) => (v.empresa.trim() ? null : { empresa: 'Indica tu empresa' }) },
  { id: 'confirmar' },
]

const titulos = ['Tu cuenta', 'Tu empresa', 'Confirmar']

function Pasos({ enviado }: { enviado: boolean }) {
  const { values, setValue, errors, activeStep, next, back, isFirstStep, isLastStep, submit } = useMultiStepForm<Valores>()
  if (enviado) return <p className="text-lg font-black">¡Listo, {values.nombre}! Revisa tu correo.</p>
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {titulos.map((t, i) => (
          <div
            key={t}
            className={`flex-1 border-3 border-foreground px-2 py-1 text-center text-xs font-bold uppercase ${i <= activeStep ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
          >
            {i + 1}. {t}
          </div>
        ))}
      </div>
      {activeStep === 0 && (
        <div className="space-y-3">
          <Input placeholder="Nombre" value={values.nombre} onChange={(e) => setValue('nombre', e.target.value)} />
          {errors.nombre && <p className="text-sm font-bold text-destructive">{errors.nombre}</p>}
          <Input placeholder="correo@ejemplo.com" value={values.email} onChange={(e) => setValue('email', e.target.value)} />
          {errors.email && <p className="text-sm font-bold text-destructive">{errors.email}</p>}
        </div>
      )}
      {activeStep === 1 && (
        <div className="space-y-3">
          <Input placeholder="Nombre de la empresa" value={values.empresa} onChange={(e) => setValue('empresa', e.target.value)} />
          {errors.empresa && <p className="text-sm font-bold text-destructive">{errors.empresa}</p>}
        </div>
      )}
      {activeStep === 2 && (
        <ul className="space-y-1 text-sm">
          <li><b>Nombre:</b> {values.nombre}</li>
          <li><b>Email:</b> {values.email}</li>
          <li><b>Empresa:</b> {values.empresa}</li>
        </ul>
      )}
      <div className="flex justify-between">
        <Button variant="outline" onClick={back} disabled={isFirstStep}>Atrás</Button>
        {isLastStep ? <Button onClick={submit}>Enviar</Button> : <Button onClick={next}>Siguiente</Button>}
      </div>
    </div>
  )
}

export default function Demo() {
  const [enviado, setEnviado] = useState(false)
  return (
    <div className="w-[420px] border-3 border-foreground bg-background p-6 shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
      <MultiStepForm<Valores>
        steps={steps}
        initialValues={{ nombre: 'Lucía Pérez', email: 'lucia@acme.es', empresa: '' }}
        onSubmit={() => setEnviado(true)}
      >
        <Pasos enviado={enviado} />
      </MultiStepForm>
    </div>
  )
}
