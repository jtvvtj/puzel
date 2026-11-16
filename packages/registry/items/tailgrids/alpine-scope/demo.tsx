import { AlpineScope } from "./alpine-scope"

export default function Demo() {
  return (
    <AlpineScope className="w-full max-w-md">
      <div data-x-data="{ tab: 1, open: false }" className="space-y-4">
        <div className="flex gap-2 rounded-lg border border-[#DFE4EA] p-2 dark:border-[#374151]">
          {["Inicio", "Equipo", "Contacto"].map((label, i) => (
            <button
              key={label}
              type="button"
              data-x-click={`tab = ${i + 1}`}
              data-x-class={`tab === ${i + 1} ? 'bg-[#3758F9] text-white' : 'text-[#637381] dark:text-[#9CA3AF]'`}
              className="rounded-md px-4 py-2 text-sm font-medium"
            >
              {label}
            </button>
          ))}
        </div>
        <p data-x-show="tab === 1" className="text-sm text-[#637381] dark:text-[#9CA3AF]">
          Bienvenido: este contenido se muestra con la primera pestaña.
        </p>
        <p data-x-show="tab === 2" className="text-sm text-[#637381] dark:text-[#9CA3AF]">
          Conoce al equipo que hace posible el proyecto.
        </p>
        <p data-x-show="tab === 3" className="text-sm text-[#637381] dark:text-[#9CA3AF]">
          Escríbenos y te responderemos en menos de 24 horas.
        </p>
        <div data-x-click-outside="open = false" className="relative">
          <button
            type="button"
            data-x-click="open = !open"
            className="rounded-md bg-[#111928] px-4 py-2 text-sm font-medium text-white dark:bg-[#1F2A37]"
          >
            Más opciones
          </button>
          <ul data-x-show="open" className="absolute z-10 mt-2 w-44 rounded-md bg-white py-2 text-sm shadow-lg dark:bg-[#1F2A37]">
            <li className="px-4 py-1.5 text-[#637381] dark:text-[#9CA3AF]">Editar</li>
            <li className="px-4 py-1.5 text-[#637381] dark:text-[#9CA3AF]">Duplicar</li>
            <li className="px-4 py-1.5 text-[#637381] dark:text-[#9CA3AF]">Eliminar</li>
          </ul>
        </div>
      </div>
    </AlpineScope>
  )
}
