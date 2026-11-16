import { TreeView, type TreeNode } from '@reg/boldkit/tree-view/tree-view'
import { File, Folder } from 'lucide-react'

const f = <Folder className="h-4 w-4" />
const a = <File className="h-4 w-4" />

const data: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    icon: f,
    children: [
      {
        id: 'componentes',
        label: 'componentes',
        icon: f,
        children: [
          { id: 'boton', label: 'Boton.tsx', icon: a },
          { id: 'tarjeta', label: 'Tarjeta.tsx', icon: a },
        ],
      },
      { id: 'app', label: 'App.tsx', icon: a },
      { id: 'main', label: 'main.tsx', icon: a },
    ],
  },
  { id: 'public', label: 'public', icon: f, children: [{ id: 'logo', label: 'logo.svg', icon: a }] },
  { id: 'readme', label: 'LEEME.md', icon: a },
]

export default function Demo() {
  return (
    <div className="w-[320px]">
      <TreeView data={data} defaultExpandedIds={['src', 'componentes']} defaultSelectedIds={['app']} selectionMode="single" showIcons />
    </div>
  )
}
