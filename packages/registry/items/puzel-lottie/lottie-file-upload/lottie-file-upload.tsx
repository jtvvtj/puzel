import { useEffect, useId, useMemo, useRef, useState, type DragEvent } from 'react'
import { Lottie } from 'lottie-react'
import { cn } from '@reg/lib/utils'
import { createSuccessAnimation } from '@reg/puzel-lottie/lottie-success/animation'
import { createUploadAnimation } from './animation'

export type LottieFileUploadProps = {
  /** Título de la zona */
  title?: string
  /** Texto de ayuda */
  hint?: string
  /** Tipos aceptados (atributo accept) */
  accept?: string
  /** Permitir varios archivos */
  multiple?: boolean
  /** Color principal */
  color?: string
  /** Color de la nube */
  cloudColor?: string
  /** Duración de la carga simulada en ms (0 = sin simulación) */
  simulateMs?: number
  /** Se llama con los archivos elegidos */
  onFiles?: (files: File[]) => void
  className?: string
}

type Phase = 'idle' | 'uploading' | 'done'

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`

/** Zona para arrastrar o elegir archivos con nube animada, progreso y check final. */
export function LottieFileUpload({
  title = 'Arrastra tus archivos aquí',
  hint = 'PNG, JPG o PDF · hasta 10 MB',
  accept = 'image/*,.pdf',
  multiple = true,
  color = '#6366f1',
  cloudColor = '#e0e7ff',
  simulateMs = 1800,
  onFiles,
  className,
}: LottieFileUploadProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const upload = useMemo(() => createUploadAnimation({ color, cloud: cloudColor }), [color, cloudColor])
  const success = useMemo(() => createSuccessAnimation({ color }), [color])
  const [dragging, setDragging] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [files, setFiles] = useState<File[]>([])
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (phase !== 'uploading') return
    if (simulateMs <= 0) {
      setPhase('done')
      return
    }
    const started = performance.now()
    const timer = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - started) / simulateMs)
      setProgress(p)
      if (p >= 1) {
        window.clearInterval(timer)
        setPhase('done')
      }
    }, 50)
    return () => window.clearInterval(timer)
  }, [phase, simulateMs])

  const take = (list: FileList | null) => {
    const picked = Array.from(list ?? [])
    if (!picked.length) return
    setFiles(multiple ? picked : picked.slice(0, 1))
    setProgress(0)
    setPhase('uploading')
    onFiles?.(picked)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    take(e.dataTransfer.files)
  }

  const reset = () => {
    setPhase('idle')
    setFiles([])
    setProgress(0)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        if (phase === 'idle') setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={phase === 'idle' ? onDrop : (e) => e.preventDefault()}
      className={cn(
        'flex w-full max-w-md flex-col items-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition',
        dragging ? 'scale-[1.01]' : 'border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900',
        className,
      )}
      style={dragging ? { borderColor: color, backgroundColor: `${color}12` } : undefined}
    >
      {phase === 'done' ? (
        <>
          <Lottie src={success} loop={false} autoplay aria-hidden style={{ width: 120, height: 120 }} />
          <p className="text-base font-semibold text-neutral-900 dark:text-white">{files.length === 1 ? 'Archivo subido' : `${files.length} archivos subidos`}</p>
        </>
      ) : (
        <>
          <Lottie src={upload} loop autoplay speed={dragging ? 1.8 : 1} aria-hidden style={{ width: 120, height: 120 }} />
          <p className="text-base font-semibold text-neutral-900 dark:text-white">{phase === 'uploading' ? 'Subiendo…' : dragging ? 'Suelta para subir' : title}</p>
          {phase === 'idle' && (
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              {hint} ·{' '}
              <label htmlFor={id} className="cursor-pointer font-semibold underline-offset-2 hover:underline" style={{ color }}>
                elige desde tu equipo
              </label>
            </p>
          )}
        </>
      )}

      <input ref={inputRef} id={id} type="file" accept={accept} multiple={multiple} className="sr-only" onChange={(e) => take(e.target.files)} />

      {files.length > 0 && (
        <ul className="mt-5 w-full space-y-2 text-left">
          {files.slice(0, 4).map((f) => (
            <li key={f.name + f.size} className="rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-800">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate font-medium text-neutral-800 dark:text-neutral-200">{f.name}</span>
                <span className="shrink-0 text-xs text-neutral-500 tabular-nums">{formatSize(f.size)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                <div className="h-full rounded-full transition-[width]" style={{ width: `${(phase === 'done' ? 1 : progress) * 100}%`, backgroundColor: color }} />
              </div>
            </li>
          ))}
          {files.length > 4 && <li className="text-xs text-neutral-500">y {files.length - 4} más…</li>}
        </ul>
      )}

      {phase === 'done' && (
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
          style={{ backgroundColor: color }}
        >
          Subir otro archivo
        </button>
      )}
    </div>
  )
}
