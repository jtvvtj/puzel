/** Diálogo "Proyectos": lista los proyectos guardados y permite abrir, renombrar, duplicar, borrar o crear. */
import { useEffect, useState } from 'react'
import { Check, Copy, FolderOpen, Pencil, Plus, Trash2, X } from '@/components/icons'
import { Button, Dialog, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT, locale } from '@/lib/idioma'
import { deleteProject, duplicateProject, listProjects, MAX_NAME, updateProject, type ProjectSummary } from './projects'

const fmt = () => new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' })

export function ProjectsDialog({
  open,
  onClose,
  currentId,
  onOpen,
  onNew,
  onRenamed,
  beforeList,
}: {
  open: boolean
  onClose: () => void
  currentId: string | null
  onOpen: (id: string) => void
  onNew: () => void
  /** el proyecto abierto cambió de nombre */
  onRenamed: (id: string, name: string) => void
  /** guarda lo pendiente antes de listar (para que "actualizado" y el conteo sean reales) */
  beforeList?: () => Promise<void>
}) {
  const t = useT()
  const [list, setList] = useState<ProjectSummary[] | null>(null)
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)

  const refresh = async () => {
    try {
      await beforeList?.()
      setList(await listProjects())
    } catch (e) {
      toast(t('pantalla-lienzo.proyectos.leer_error', { error: (e as Error).message }))
      setList([])
    }
  }

  useEffect(() => {
    if (open) void refresh()
    else setEditing(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const commitRename = async () => {
    if (!editing) return
    const name = editing.name.trim()
    if (name) {
      await updateProject(editing.id, { name })
      if (editing.id === currentId) onRenamed(editing.id, name)
    }
    setEditing(null)
    void refresh()
  }

  const remove = async (p: ProjectSummary) => {
    if (!window.confirm(t('pantalla-lienzo.proyectos.borrar_confirmar', { nombre: p.name }))) return
    await deleteProject(p.id)
    toast(t('pantalla-lienzo.proyectos.borrado', { nombre: p.name }))
    if (p.id === currentId) {
      const rest = (await listProjects()).filter((x) => x.id !== p.id)
      if (rest[0]) onOpen(rest[0].id)
      else onNew()
      onClose()
      return
    }
    void refresh()
  }

  const duplicate = async (p: ProjectSummary) => {
    const copy = await duplicateProject(p.id)
    if (copy) toast(t('pantalla-lienzo.proyectos.creado', { nombre: copy.name }))
    void refresh()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('pantalla-lienzo.comun.proyectos')}
      description={t('pantalla-lienzo.proyectos.descripcion')}
      className="max-w-2xl"
      footer={
        <Button
          variant="primary"
          onClick={() => {
            onNew()
            onClose()
          }}
        >
          <Plus /> {t('pantalla-lienzo.proyectos.en_blanco')}
        </Button>
      }
    >
      <div className="px-5 pb-4">
        {list === null ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t('pantalla-lienzo.comun.cargando')}</p>
        ) : list.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t('pantalla-lienzo.proyectos.vacio')}</p>
        ) : (
          <ul className="space-y-px overflow-hidden rounded-xl">
            {list.map((p) => {
              const isCurrent = p.id === currentId
              const isEditing = editing?.id === p.id
              return (
                <li key={p.id} className={cn('flex items-center gap-3 px-3 py-2.5', isCurrent && 'bg-accent/50')}>
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <form
                        className="flex items-center gap-1.5"
                        onSubmit={(e) => {
                          e.preventDefault()
                          void commitRename()
                        }}
                      >
                        <input
                          autoFocus
                          value={editing.name}
                          maxLength={MAX_NAME}
                          onChange={(e) => setEditing({ id: p.id, name: e.target.value })}
                          onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setEditing(null))}
                          aria-label={t('pantalla-lienzo.proyectos.nuevo_nombre')}
                          className="h-8 min-w-0 flex-1 rounded-md bg-[var(--campo)] px-2 text-sm"
                        />
                        <Button type="submit" size="icon-sm" variant="ghost" aria-label={t('pantalla-lienzo.proyectos.guardar_nombre')}>
                          <Check />
                        </Button>
                        <Button type="button" size="icon-sm" variant="ghost" aria-label={t('pantalla-lienzo.comun.cancelar')} onClick={() => setEditing(null)}>
                          <X />
                        </Button>
                      </form>
                    ) : (
                      <>
                        <p className="truncate text-sm font-medium">
                          {p.name}
                          {isCurrent && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-enlace">{t('pantalla-lienzo.proyectos.abierto')}</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t('pantalla-lienzo.proyectos.bloques_actualizado', { n: p.blocks, fecha: fmt().format(p.updatedAt) })}
                        </p>
                      </>
                    )}
                  </div>
                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-0.5">
                      {!isCurrent && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            onOpen(p.id)
                            onClose()
                          }}
                        >
                          <FolderOpen /> {t('pantalla-lienzo.comun.abrir')}
                        </Button>
                      )}
                      <Button size="icon-sm" variant="ghost" title={t('pantalla-lienzo.comun.renombrar')} aria-label={t('pantalla-lienzo.proyectos.renombrar_aria', { nombre: p.name })} onClick={() => setEditing({ id: p.id, name: p.name })}>
                        <Pencil />
                      </Button>
                      <Button size="icon-sm" variant="ghost" title={t('pantalla-lienzo.comun.duplicar')} aria-label={t('pantalla-lienzo.proyectos.duplicar_aria', { nombre: p.name })} onClick={() => void duplicate(p)}>
                        <Copy />
                      </Button>
                      <Button size="icon-sm" variant="ghost" title={t('pantalla-lienzo.comun.borrar')} aria-label={t('pantalla-lienzo.proyectos.borrar_aria', { nombre: p.name })} onClick={() => void remove(p)}>
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
