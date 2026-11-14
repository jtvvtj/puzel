import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface TooltipTriggeringProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipTriggering({ text = "Tooltip hover", className }: TooltipTriggeringProps) {
  return (
    <FlowbiteScope
      className={className ? "flex justify-center pt-8 " + className : "flex justify-center pt-8"}
    >
      {/* Show tooltip on hover */}
      {" "}
      <button
        data-tooltip-target="tooltip-hover"
        data-tooltip-trigger="hover"
        type="button"
        className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        {text}
      </button>
      <div
        id="tooltip-hover"
        role="tooltip"
        className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
      >
        Tooltip content
        <div className="tooltip-arrow" data-popper-arrow="" />
      </div>
      {/* Show tooltip on click */}
      {" "}
      <button
        data-tooltip-target="tooltip-click"
        data-tooltip-trigger="click"
        type="button"
        className="ms-3 text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        Tooltip click
      </button>
      <div
        id="tooltip-click"
        role="tooltip"
        className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
      >
        Tooltip content
        <div className="tooltip-arrow" data-popper-arrow="" />
      </div>
    </FlowbiteScope>
  )
}
