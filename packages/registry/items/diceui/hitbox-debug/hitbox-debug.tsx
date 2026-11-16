import { Hitbox } from "@reg/diceui/hitbox/hitbox";
import { Checkbox } from "@reg/shadcn/checkbox/checkbox";

export default function HitboxDebugDemo() {
  return (
    <div className="flex items-center gap-8">
      <div className="flex flex-col items-center gap-4">
        <Hitbox debug={false}>
          <Checkbox />
        </Hitbox>
        <p className="text-sm text-muted-foreground">debug=false</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox debug>
          <Checkbox />
        </Hitbox>
        <p className="text-sm text-muted-foreground">debug=true</p>
      </div>
    </div>
  );
}

export { HitboxDebugDemo }
