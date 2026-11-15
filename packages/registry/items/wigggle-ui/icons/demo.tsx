import { Icons } from "@reg/wigggle-ui/icons/icons";

// Icons es un objeto de componentes SVG: se muestran todos en rejilla
export default function Demo() {
  return (
    <div className="grid grid-cols-5 gap-4">
      {Object.entries(Icons).map(([name, Icon]) => (
        <div key={name} className="flex flex-col items-center gap-2 rounded-lg border p-3">
          <Icon className="size-6" />
          <span className="text-[10px] text-muted-foreground">{name}</span>
        </div>
      ))}
    </div>
  );
}
