import { Button } from "@reg/shadcn/button/button"
import { CoolMode } from "@reg/magicui/cool-mode/cool-mode"

export default function CoolModeDemo() {
  return (
    <div className="relative justify-center">
      <CoolMode>
        <Button>Click Me!</Button>
      </CoolMode>
    </div>
  )
}
