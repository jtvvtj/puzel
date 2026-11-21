/** Diálogo "Proyectos": lista los proyectos guardados y permite abrir, renombrar, duplicar, borrar o crear. */
import { useEffect, useState } from 'react'
import { Check, Copy, FolderOpen, Pencil, Plus, Trash2, X } from '@/components/icons'
import { Button, Dialog, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { deleteProject, duplicateProject, listProjects, MAX_NAME, updateProject, type ProjectSummary } from './projects'

const fmt = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' })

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
  const [list, setList] = useState<ProjectSummary[] | null>(null)
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)

  const refresh = async () => {
    try {
      await beforeList?.()
      setList(await listProjects())
    } catch (e) {
      toast(`No se pudieron leer los proyectos: ${(e as Error).message}`)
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
    if (!window.confirm(`¿Borrar "${p.name}"? No se puede deshacer.`)) return
    await deleteProject(p.id)
    toast(`"${p.name}" borrado`)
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
    if (copy) toast(`Creado "${copy.name}"`)
    void refresh()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Proyectos"
      description="Se guardan en este navegador (IndexedDB). Exporta a JSON para respaldarlos o llevarlos a otro equipo."
      className="max-w-2xl"
      footer={
        <Button
          variant="primary"
          onClick={() => {
            onNew()
            onClose()
          }}
        >
          <Plus /> Proyecto en blanco
        </Button>
      }
    >
      <div className="px-5 pb-4">
        {list === null ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Cargando…</p>
        ) : list.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No hay proyectos guardados.</p>
        ) : (
          <ul className="divide-y rounded-xl border">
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
                          aria-label="Nuevo nombre"
                          className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
                        />
                        <Button type="submit" size="icon-sm" variant="ghost" aria-label="Guardar nombre">
                          <Check />
                        </Button>
                        <Button type="button" size="icon-sm" variant="ghost" aria-label="Cancelar" onClick={() => setEditing(null)}>
                          <X />
                        </Button>
                      </form>
                    ) : (
                      <>
                        <p className="truncate text-sm font-medium">
                          {p.name}
                          {isCurrent && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">abierto</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {p.blocks} bloque{p.blocks === 1 ? '' : 's'} · actualizado {fmt.format(p.updatedAt)}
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
                          <FolderOpen /> Abrir
                        </Button>
                      )}
                      <Button size="icon-sm" variant="ghost" title="Renombrar" aria-label={`Renombrar ${p.name}`} onClick={() => setEditing({ id: p.id, name: p.name })}>
                        <Pencil />
                      </Button>
                      <Button size="icon-sm" variant="ghost" title="Duplicar" aria-label={`Duplicar ${p.name}`} onClick={() => void duplicate(p)}>
                        <Copy />
                      </Button>
                      <Button size="icon-sm" variant="ghost" title="Borrar" aria-label={`Borrar ${p.name}`} onClick={() => void remove(p)}>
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
