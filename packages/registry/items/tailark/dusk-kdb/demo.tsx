import { Kbd, KbdGroup } from './kdb'

export default function Demo() {
  return (
    <div className="flex flex-col items-center gap-4 p-6 text-sm text-muted-foreground">
      <p>
        Pulsa <Kbd>⌘</Kbd> <Kbd>K</Kbd> para abrir la búsqueda
      </p>
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>Shift</Kbd>
        <Kbd>P</Kbd>
      </KbdGroup>
    </div>
  )
}
