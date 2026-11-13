import { DirectionProvider } from "@reg/shadcn/direction/direction"
import { Slider } from "@reg/shadcn/slider/slider"
import { Switch } from "@reg/shadcn/switch/switch"
import { Tabs, TabsList, TabsTrigger } from "@reg/shadcn/tabs/tabs"

function Panel({ dir, title, labels }: { dir: "ltr" | "rtl"; title: string; labels: [string, string, string, string] }) {
  return (
    <DirectionProvider dir={dir}>
      <div dir={dir} className="flex flex-1 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground">
        <div className="flex items-center justify-between text-sm font-medium">
          <span>{title}</span>
          <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">{dir}</span>
        </div>
        <Tabs defaultValue="a">
          <TabsList>
            <TabsTrigger value="a">{labels[0]}</TabsTrigger>
            <TabsTrigger value="b">{labels[1]}</TabsTrigger>
          </TabsList>
        </Tabs>
        <Slider defaultValue={[35]} max={100} step={1} />
        <label className="flex items-center gap-2 text-sm">
          <Switch defaultChecked /> {labels[2]}
        </label>
        <p className="text-xs text-muted-foreground">{labels[3]}</p>
      </div>
    </DirectionProvider>
  )
}

export default function DirectionDemo() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-3 sm:flex-row">
      <Panel dir="ltr" title="Español" labels={["Cuenta", "Clave", "Notificaciones", "El control avanza de izquierda a derecha."]} />
      <Panel dir="rtl" title="العربية" labels={["الحساب", "كلمة المرور", "الإشعارات", "يتحرك عنصر التحكم من اليمين إلى اليسار."]} />
    </div>
  )
}
