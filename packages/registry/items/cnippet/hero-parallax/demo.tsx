import { useRef } from "react";
import { HeroParallax } from "@reg/cnippet/hero-parallax/hero-parallax";

const COLORS = [
  ["#6366f1", "#a855f7"],
  ["#0ea5e9", "#22d3ee"],
  ["#10b981", "#84cc16"],
  ["#f59e0b", "#ef4444"],
  ["#ec4899", "#f43f5e"],
  ["#14b8a6", "#3b82f6"],
];

const thumb = (label: string, i: number) => {
  const [a, b] = COLORS[i % COLORS.length]!;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="448"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="448" fill="url(#g)"/><text x="50%" y="50%" fill="white" font-family="sans-serif" font-size="40" font-weight="600" text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const names = [
  "Tienda Aurora", "Café Origen", "Estudio Norte", "Viajes Sur", "Banco Ágil",
  "Clínica Vida", "Moda Lúa", "Ruta Verde", "Pixel Lab", "Casa Roble",
  "Fit Club", "Libros Faro", "Mar Azul", "Agro Andes", "Nube Uno",
];

const products = names.map((title, i) => ({ title, link: "#", thumbnail: thumb(title, i) }));

export default function HeroParallaxDemo() {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="h-full w-full overflow-y-auto" ref={ref}>
      <HeroParallax containerRef={ref} products={products}>
        <h1 className="font-bold text-3xl md:text-5xl">Proyectos que nos enorgullecen</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Diseñamos y construimos productos digitales para marcas de toda Latinoamérica.
        </p>
      </HeroParallax>
    </div>
  );
}
