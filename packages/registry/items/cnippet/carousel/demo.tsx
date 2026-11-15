import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@reg/cnippet/carousel/carousel";

const slides = [
  { title: "Montaña", desc: "Rutas de senderismo en los Andes" },
  { title: "Playa", desc: "Atardeceres en la costa del Pacífico" },
  { title: "Ciudad", desc: "Arquitectura y vida nocturna" },
  { title: "Bosque", desc: "Cabañas entre pinos y lagos" },
  { title: "Desierto", desc: "Noches estrelladas en Atacama" },
];

export default function CarouselDemo() {
  return (
    <div className="w-full max-w-xs px-12">
      <Carousel opts={{ loop: true }}>
        <CarouselContent>
          {slides.map((s, i) => (
            <CarouselItem key={s.title}>
              <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border bg-card p-6 text-center">
                <span className="text-4xl font-semibold">{i + 1}</span>
                <span className="font-medium">{s.title}</span>
                <span className="text-muted-foreground text-sm">{s.desc}</span>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}
