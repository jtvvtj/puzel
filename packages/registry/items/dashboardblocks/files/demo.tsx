import { DownloadIcon, PencilIcon, Share2Icon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'

import {
  FileActionsMenu,
  FileBreadcrumbs,
  FileDropzone,
  FileKindIcon,
  FileUploadItem,
  FileUploadList,
  formatFileSize,
  useFileUploads,
  type FileAction,
  type FileBreadcrumb,
  type FileUpload,
  type UploadFn,
} from '@reg/dashboardblocks/files/files'

/** Simula una subida: avanza el progreso en pasos y respeta la cancelación. */
const fakeUpload: UploadFn = (file, { onProgress, signal }) =>
  new Promise((resolve, reject) => {
    let progress = 0
    const timer = setInterval(() => {
      progress = Math.min(1, progress + 0.08)
      onProgress(progress)
      if (progress >= 1) {
        clearInterval(timer)
        resolve({ url: `https://archivos.ejemplo.es/${encodeURIComponent(file.name)}` })
      }
    }, 250)
    signal.addEventListener('abort', () => {
      clearInterval(timer)
      reject(new DOMException('Cancelada', 'AbortError'))
    })
  })

const initialUploads: FileUpload[] = [
  {
    id: 'u1',
    name: 'presupuesto-reforma-2026.pdf',
    type: 'application/pdf',
    size: 2_480_000,
    progress: 1,
    status: 'done',
  },
  {
    id: 'u2',
    name: 'fotos-obra-marzo.zip',
    type: 'application/zip',
    size: 48_600_000,
    progress: 0.42,
    status: 'uploading',
  },
  {
    id: 'u3',
    name: 'planos-cocina.dwg',
    type: '',
    size: 12_300_000,
    progress: 0,
    status: 'error',
    error: 'Se perdió la conexión. Vuelve a intentarlo.',
  },
]

const folders: FileBreadcrumb[] = [
  { id: 'root', label: 'Mis archivos' },
  { id: 'clientes', label: 'Clientes' },
  { id: 'lumen', label: 'Lumen Estudio' },
  { id: 'reforma', label: 'Reforma 2026' },
]

const stored = [
  { name: 'Contrato firmado.pdf', type: 'application/pdf', size: 845_000, updated: '12 mar 2026' },
  { name: 'Mediciones.xlsx', type: '', size: 128_400, updated: '10 mar 2026' },
  { name: 'Render salón.png', type: 'image/png', size: 3_920_000, updated: '8 mar 2026' },
  { name: 'Visita de obra.mp4', type: 'video/mp4', size: 96_200_000, updated: '5 mar 2026' },
]

const actionsFor = (): FileAction[] => [
  { label: 'Descargar', icon: <DownloadIcon />, onSelect: () => undefined },
  { label: 'Compartir', icon: <Share2Icon />, onSelect: () => undefined },
  { label: 'Renombrar', icon: <PencilIcon />, onSelect: () => undefined },
  {
    label: 'Eliminar',
    icon: <Trash2Icon />,
    variant: 'destructive',
    onSelect: () => undefined,
  },
]

export default function Demo() {
  const [path, setPath] = useState(folders)
  const { add, cancel, remove, retry, uploads } = useFileUploads({
    initialUploads,
    upload: fakeUpload,
  })

  return (
    <div className='flex w-full max-w-3xl flex-col gap-5 p-6'>
      <FileBreadcrumbs
        items={path}
        label='Ruta de la carpeta'
        onNavigate={(id) => setPath(folders.slice(0, folders.findIndex((f) => f.id === id) + 1))}
      />
      <FileDropzone
        accept='.pdf,.zip,.dwg,image/*'
        maxSize={100_000_000}
        maxFiles={10}
        title='Arrastra archivos aquí o selecciónalos'
        hint='PDF, imágenes, ZIP o DWG de hasta 100 MB'
        onFiles={add}
      />
      <FileUploadList label='Subidas'>
        {uploads.map((upload) => (
          <FileUploadItem
            key={upload.id}
            upload={upload}
            onCancel={cancel}
            onRemove={remove}
            onRetry={retry}
          />
        ))}
      </FileUploadList>
      <ul className='flex flex-col border-t'>
        {stored.map((file) => (
          <li key={file.name} className='flex items-center gap-3 border-b py-2.5'>
            <FileKindIcon name={file.name} type={file.type} size='sm' />
            <div className='flex min-w-0 flex-1 flex-col'>
              <span className='truncate text-sm font-medium'>{file.name}</span>
              <span className='text-muted-foreground text-xs tabular-nums'>
                {formatFileSize(file.size)} · {file.updated}
              </span>
            </div>
            <FileActionsMenu actions={actionsFor()} label={`Acciones de ${file.name}`} />
          </li>
        ))}
      </ul>
    </div>
  )
}
