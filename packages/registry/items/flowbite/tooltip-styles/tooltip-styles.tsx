import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface TooltipStylesProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipStyles({ text = "Light tooltip", className }: TooltipStylesProps) {
  return (
    <FlowbiteScope
      className={className ? "flex justify-center pt-8 " + className : "flex justify-center pt-8"}
    >
      {/* Light style tooltip */}
      {" "}
      <button
        data-tooltip-target="tooltip-light"
        data-tooltip-style="light"
        type="button"
        className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        {text}
      </button>
      <div
        id="tooltip-light"
        role="tooltip"
        className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-gray-900 bg-white border border-gray-200 rounded-lg shadow-xs opacity-0 tooltip"
      >
        Tooltip content
        <div className="tooltip-arrow" data-popper-arrow="" />
      </div>
      {/* Dark style tooltip */}
      {" "}
      <button
        data-tooltip-target="tooltip-dark"
        type="button"
        className="ms-3 text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        Dark tooltip
      </button>
      <div
        id="tooltip-dark"
        role="tooltip"
        className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
      >
        Tooltip content
        <div className="tooltip-arrow" data-popper-arrow="" />
      </div>
    </FlowbiteScope>
  )
}
