import { ScrollSnapSections } from "@reg/cnippet/scroll-snap-sections/scroll-snap-sections";

const sections = [
  { id: "inicio", label: "Inicio", title: "Bienvenido", text: "Desplázate para recorrer cada sección.", bg: "bg-indigo-500" },
  { id: "producto", label: "Producto", title: "Nuestro producto", text: "Diseñado para equipos que avanzan rápido.", bg: "bg-sky-500" },
  { id: "precios", label: "Precios", title: "Planes simples", text: "Empieza gratis y escala cuando lo necesites.", bg: "bg-emerald-500" },
  { id: "contacto", label: "Contacto", title: "Hablemos", text: "Escríbenos a hola@ejemplo.com", bg: "bg-amber-500" },
].map((s) => ({
  id: s.id,
  label: s.label,
  className: `${s.bg} text-white`,
  content: (
    <div className="flex size-full flex-col items-center justify-center gap-2 p-6 text-center">
      <h2 className="font-semibold text-3xl">{s.title}</h2>
      <p className="text-white/80">{s.text}</p>
    </div>
  ),
}));

export default function ScrollSnapSectionsDemo() {
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-xl border">
      <ScrollSnapSections className="h-[300px]" sections={sections} />
    </div>
  );
}
