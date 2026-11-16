import { Bold, Italic, Underline } from 'lucide-react'
import { Toggle } from './toggle'

export default function Demo() {
  return (
    <div className="flex gap-2 p-6">
      <Toggle aria-label="Negrita" defaultPressed><Bold /></Toggle>
      <Toggle variant="outline" aria-label="Cursiva"><Italic /></Toggle>
      <Toggle variant="outline" aria-label="Subrayado"><Underline /></Toggle>
    </div>
  )
}
