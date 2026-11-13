import { Label } from "@reg/shadcn/label/label"
import { Switch } from "@reg/shadcn/switch/switch"

export default function SwitchDemo() {
  return (
    <div className="flex items-center space-x-2">
      <Switch id="airplane-mode" />
      <Label htmlFor="airplane-mode">Airplane Mode</Label>
    </div>
  )
}
