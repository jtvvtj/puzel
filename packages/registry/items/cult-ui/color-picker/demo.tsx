import { useState } from "react"

import { ColorPicker } from "@reg/cult-ui/color-picker/color-picker"

export default function ColorPickerDemo() {
  const [color, setColor] = useState("#6D28D9")

  return (
    <div className="flex flex-col items-center gap-4 p-6">
      <ColorPicker color={color} onChange={setColor} />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span
          className="size-4 rounded-full border"
          style={{ backgroundColor: color }}
        />
        Color de marca: <span className="font-mono">{color}</span>
      </div>
    </div>
  )
}
