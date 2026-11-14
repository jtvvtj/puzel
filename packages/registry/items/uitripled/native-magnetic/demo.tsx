import { NativeMagnetic } from "@reg/uitripled/native-magnetic/native-magnetic";

export default function NativeMagneticDemo() {
  return (
    <div className="flex items-center gap-6">
      <NativeMagnetic className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">
        Pasa el cursor
      </NativeMagnetic>
      <NativeMagnetic strength={0.5} className="rounded-full border px-6 py-3 text-sm font-medium">
        Más fuerza
      </NativeMagnetic>
    </div>
  );
}
