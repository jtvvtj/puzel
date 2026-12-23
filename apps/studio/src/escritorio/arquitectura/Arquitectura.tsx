/**
 * «Arquitectura» de la app: dos pestañas sobre el MISMO modelo real (GET /apps/:id/arquitectura, docs/arquitectura/contrato.md):
 * «Diseño del sistema» (componentes, interacciones, flujos y notas senior; SistemaVista) e «Infraestructura» (dónde corre
 * cada parte y cuánto cuesta; InfraVista). Si la app usa AWS, además «Revisar con las reglas de AWS» (RevisionAws). Reemplaza a la vieja MapaInfra.tsx (misma ruta /mi/mapa-app).
 */
import { useState, type ComponentProps } from 'react'
import { Dicho, ElegirApp, Espera, SinApp, useMiApp } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { IR } from '@/lib/notas'
import type { Resumen } from '@/lib/taller'
import { useArquitectura } from './fuente'
import { InfraVista } from './InfraVista'
import { DialogoRevision, RevisionVista } from './RevisionAws'
import { corriendo, useRevisionAws } from './revision-aws'
import { BOTON, CSS_SISTEMA } from './SistemaComun'
import { SistemaVista } from './SistemaVista'

type Pestana = 'sistema' | 'infra' | 'aws'
const CLAVE = 'puzel-arquitectura-pestana'
const NOMBRE: Record<Pestana, string> = { sistema: 'sistema.contenedor.sistema', infra: 'sistema.contenedor.infra', aws: 'revision-aws.pestana' }
const SUBTITULO: Record<Pestana, string> = { sistema: 'sistema.contenedor.sistema_sub', infra: 'sistema.contenedor.infra_sub', aws: 'revision-aws.sub' }

export function ArquitecturaPage() {
  const t = useT()
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <div className="p-8"><Dicho>{error}</Dicho></div> : <SinApp para={t('sistema.contenedor.sin_app')} />
  return <Contenedor key={app.id} a={app} />
}

function Contenedor({ a }: { a: Resumen }) {
  const t = useT()
  const [elegida, setElegida] = useState<Pestana>(() => {
    // desde «Notas» se llega a una pieza: se abre en «Diseño del sistema»
    try {
      if (localStorage.getItem(IR.infra)) return 'sistema'
      const antes = localStorage.getItem(CLAVE)
      return antes === 'infra' || antes === 'aws' ? antes : 'sistema'
    } catch {
      return 'sistema'
    }
  })
  const cambiar = (p: Pestana) => {
    setElegida(p)
    try {
      localStorage.setItem(CLAVE, p)
    } catch {}
  }
  const { m, error, ejemplo, otraVez, poner } = useArquitectura(a.id)
  const aws = useRevisionAws(a.id)
  const [dialogo, setDialogo] = useState(false)
  // la pestaña de AWS está solo si hay algo que mostrar
  const conAws = !!aws.d?.revision
  const pestana = elegida === 'aws' && !conAws ? 'sistema' : elegida
  return (
    <div className="pz-sis flex h-full min-h-0 flex-col bg-[var(--s-panel)]" data-testid="arquitectura">
      <style>{CSS_SISTEMA}</style>
      <header className="flex min-h-[56px] shrink-0 flex-wrap items-center gap-x-3.5 gap-y-2 px-5 py-2.5">
        <h1 className="text-[15px] font-semibold text-[var(--s-tit)]">{t('sistema.contenedor.titulo')}</h1>
        <div role="tablist" aria-label={t('sistema.contenedor.vista')} className="flex flex-wrap gap-0.5 rounded-[5px] bg-[var(--s-barra)] p-0.5">
          {(['sistema', 'infra', ...(conAws ? (['aws'] as const) : [])] as const).map((p) => (
            <button key={p} type="button" role="tab" id={`pz-arq-${p}`} aria-controls="pz-arq-panel" aria-selected={pestana === p} onClick={() => cambiar(p)} className={cn('h-[26px] cursor-pointer rounded-[4px] px-3 text-[12px] whitespace-nowrap', pestana === p ? 'bg-[var(--s-chip-h)] text-[var(--s-tit)]' : 'text-[var(--s-tenue)] hover:text-[var(--s-tx)]')}>
              {t(NOMBRE[p])}
            </button>
          ))}
        </div>
        <span className="min-w-0 flex-1 truncate text-[12.5px] text-[var(--s-tenue)]">{t(SUBTITULO[pestana])}</span>
        {ejemplo && <span className="rounded-[3px] bg-[color-mix(in_srgb,var(--s-ambar)_18%,transparent)] px-2 py-0.5 text-[11.5px] text-[var(--s-ambar)]">{t('sistema.contenedor.ejemplo', { nombre: ejemplo })}</span>}
        {aws.d?.usa && !(pestana === 'aws' && conAws) && (
          <button type="button" className={BOTON} data-testid="aws-boton" onClick={() => (corriendo(aws.d?.revision) ? cambiar('aws') : setDialogo(true))}>
            {t(corriendo(aws.d.revision) ? 'revision-aws.boton_corre' : 'revision-aws.boton')}
          </button>
        )}
        <ElegirApp />
      </header>
      {aws.d && <DialogoRevision d={aws.d} abierto={dialogo} cerrar={() => setDialogo(false)} empezar={async (p) => { const mal = await aws.empezar(p); if (!mal) cambiar('aws'); return mal }} />}
      <div id="pz-arq-panel" role="tabpanel" aria-labelledby={`pz-arq-${pestana}`} className="flex min-h-0 flex-1 flex-col">
        {pestana === 'aws' && aws.d ? (
          <RevisionVista app={a.id} d={aws.d} parar={aws.parar} pedirOtra={() => setDialogo(true)} verNotas={() => cambiar('sistema')} />
        ) : pestana === 'infra' ? (
          <div className="min-h-0 flex-1 overflow-auto">
            <InfraVista app={{ id: a.id, nombre: a.nombre }} modelo={(m ?? undefined) as ComponentProps<typeof InfraVista>['modelo']} alCambiar={(x) => poner(x as never)} />
          </div>
        ) : m ? (
          <SistemaVista a={a} m={m} poner={poner} />
        ) : error ? (
          <div className="flex flex-col items-start gap-3 p-6">
            <p className="text-[13px]">{error}</p>
            <button type="button" className={BOTON} onClick={otraVez}>{t('sistema.contenedor.intentar')}</button>
          </div>
        ) : (
          <p role="status" className="p-6 text-[13px] text-[var(--s-tenue)]">{t('sistema.contenedor.leyendo')}</p>
        )}
      </div>
    </div>
  )
}
