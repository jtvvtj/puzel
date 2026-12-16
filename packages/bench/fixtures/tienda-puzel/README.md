# Mi proyecto

Proyecto generado con el **Canvas de tgh**: Vite + React 19 + TypeScript + Tailwind CSS v4 (tema shadcn/ui).

## Empezar

```bash
pnpm install   # o: npm install
pnpm dev       # http://localhost:5173
pnpm build     # genera dist/
```

## Estructura

```text
src/
  page.tsx                 # la página que armaste en el canvas
  main.tsx                 # punto de entrada
  index.css                # Tailwind v4 + tokens del tema (claro/oscuro con la clase .dark)
  lib/utils.ts             # helper cn()
  components/<lib>/<name>/ # código fuente copiado de cada componente (es tuyo: edítalo)
```

## Componentes y licencias

- Solo primitivas propias (sin código de terceros).

Los textos completos de las licencias están en `THIRD_PARTY_NOTICES.md`. Si redistribuyes este proyecto, mantén ese archivo.

## Dependencias

- `react` ^19.3.1
- `react-dom` ^19.3.1
- `clsx` ^2.1.1
- `tailwind-merge` ^3.7.0
- `tw-animate-css` ^1.4.0
