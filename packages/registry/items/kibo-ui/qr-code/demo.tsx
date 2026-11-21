import { QRCode } from './qr-code'

export default function QRCodeDemo() {
  return (
    <div className="flex flex-col items-center gap-3 p-6">
      <div className="size-48 rounded-xl border bg-background p-3">
        <QRCode data="https://www.ejemplo.cl/menu/mesa-12" robustness="M" />
      </div>
      <p className="m-0 text-sm text-muted-foreground">Escanea para ver la carta de la mesa 12</p>
    </div>
  )
}
