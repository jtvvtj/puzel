/**
 * Un ícono chico por tipo de archivo, al estilo del tema Seti de VS Code (el de por defecto): una marca de color por
 * lenguaje, 16 px de ancho y 6 px de aire a la derecha (iconlabel.css). Las carpetas usan los codicons de carpeta.
 */
import { Codicon } from './Codicon'

const TIPOS: [RegExp, string, string][] = [
  [/\.tsx$/, 'TSX', '#519aba'],
  [/\.ts$/, 'TS', '#519aba'],
  [/\.jsx$/, 'JSX', '#cbcb41'],
  [/\.(js|mjs|cjs)$/, 'JS', '#cbcb41'],
  [/\.json5?$/, '{}', '#cbcb41'],
  [/\.(css|scss|sass|less)$/, '#', '#519aba'],
  [/\.html?$/, '<>', '#e37933'],
  [/\.mdx?$/, 'M↓', '#519aba'],
  [/\.(ya?ml|toml|ini)$/, '≡', '#a074c4'],
  [/\.(sh|bash|ps1|bat|cmd)$/, '>_', '#4d5a5e'],
  [/\.py$/, 'PY', '#519aba'],
  [/\.(sql|prisma)$/, 'DB', '#f55385'],
  [/\.(png|jpe?g|gif|webp|ico|avif|bmp)$/, '▣', '#a074c4'],
  [/\.svg$/, 'SVG', '#e37933'],
  [/\.pdf$/, 'PDF', '#cc3e44'],
  [/\.(xlsx?|xlsm|csv|tsv)$/, 'XLS', '#8dc149'],
  [/\.docx?$/, 'DOC', '#519aba'],
  [/(^|\/)(\.env.*|\.gitignore|\.npmrc|\.editorconfig)$/, '⚙', '#6d8086'],
]
export function IconoArchivo({ nombre }: { nombre: string }) {
  const n = nombre.toLowerCase()
  if (/(lock\.json|\.lock|lockb|lock\.ya?ml)$/.test(n)) return <Codicon n="lock" className="mr-[6px] !text-[14px] w-4 shrink-0 text-center opacity-70" />
  const x = TIPOS.find(([re]) => re.test(n))
  return (
    <span aria-hidden className="inline-flex h-[22px] w-4 shrink-0 items-center justify-center pr-0 font-mono text-[8.5px] leading-none font-bold tracking-tighter" style={{ color: x?.[2] ?? 'currentColor', marginRight: 6 }}>
      {x ? x[1] : <Codicon n="file" className="!text-[16px] opacity-80" />}
    </span>
  )
}
export function IconoCarpeta({ abierta }: { abierta: boolean }) {
  return <Codicon n={abierta ? 'folder-opened' : 'folder'} className="mr-[6px] !text-[16px] shrink-0 opacity-90" />
}
