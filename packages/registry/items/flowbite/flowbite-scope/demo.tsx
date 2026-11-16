import { FlowbiteScope } from "./flowbite-scope"

export default function Demo() {
  return (
    <FlowbiteScope className="flex flex-col items-center gap-4">
      <button
        type="button"
        data-dropdown-toggle="demo-menu"
        className="inline-flex items-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        Abrir menú
      </button>
      <div id="demo-menu" className="z-10 hidden w-44 divide-y divide-gray-100 rounded-lg bg-white shadow-sm dark:bg-gray-700">
        <ul className="py-2 text-sm text-gray-700 dark:text-gray-200">
          {["Panel", "Ajustes", "Ganancias", "Cerrar sesión"].map((t) => (
            <li key={t}>
              <a href="#" className="block px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 dark:hover:text-white">
                {t}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        data-tooltip-target="demo-tip"
        className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
      >
        Pasa el cursor
      </button>
      <div id="demo-tip" role="tooltip" className="invisible absolute z-10 inline-block rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white opacity-0 shadow-xs transition-opacity duration-300 dark:bg-gray-700">
        Tooltip de ejemplo
      </div>
    </FlowbiteScope>
  )
}
