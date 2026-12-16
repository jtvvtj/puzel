import { ProductCards1 } from "@/components/hyperui/product-cards-1/product-cards-1"
import { HoverGalleryBasico } from "@/components/daisyui/hover-gallery-basico/hover-gallery-basico"

const CAFES = [
  { title: "Café de Huila", price: "$9.990" },
  { title: "Café de Cajamarca", price: "$10.490" },
  { title: "Café de Sidama", price: "$11.990" },
]

export default function Page() {
  return (
    <main className="min-h-screen bg-background p-8 text-foreground">
      <h1 className="text-3xl font-bold">Café Andino</h1>
      <section className="mt-6 grid gap-6 sm:grid-cols-3">
        {CAFES.map((c) => (
          <ProductCards1 key={c.title} title={c.title} price={c.price} href="#" />
        ))}
      </section>
      <section className="mt-10">
        <h2 className="text-xl font-semibold">Detalle</h2>
        <HoverGalleryBasico />
      </section>
    </main>
  )
}
