/** Overlays globales del libro, montados bajo demanda por el AppShell (chunk aparte). */
import { CommandPalette } from './CommandPalette'
import { SaveDialog } from './SaveDialog'

export default function BookOverlays() {
  return (
    <>
      <CommandPalette />
      <SaveDialog />
    </>
  )
}
