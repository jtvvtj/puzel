import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface TooltipPlacementProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipPlacement({ text = "Tooltip bottom", className }: TooltipPlacementProps) {
  return (
    <FlowbiteScope
      className={className ? "flex flex-wrap justify-center py-8 " + className : "flex flex-wrap justify-center py-8"}
    >
      {/* Show tooltip on top */}
      {" "}
      <button
        data-tooltip-target="tooltip-top"
        data-tooltip-placement="top"
        type="button"
        className="mb-2 md:mb-0 text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        Tooltip top
      </button>
      <div
        id="tooltip-top"
        role="tooltip"
        className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
      >
        Tooltip on top
        <div className="tooltip-arrow" data-popper-arrow="" />
      </div>
      {/* Show tooltip on right */}
      {" "}
      <button
        data-tooltip-target="tooltip-right"
        data-tooltip-placement="right"
        type="button"
        className="ms-3 mb-2 md:mb-0 text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        Tooltip right
      </button>
      <div
        id="tooltip-right"
        role="tooltip"
        className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
      >
        Tooltip on right
        <div className="tooltip-arrow" data-popper-arrow="" />
      </div>
      {/* Show tooltip on bottom */}
      {" "}
      <button
        data-tooltip-target="tooltip-bottom"
        data-tooltip-placement="bottom"
        type="button"
        className="ms-3 mb-2 md:mb-0 text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        {text}
      </button>
      <div
        id="tooltip-bottom"
        role="tooltip"
        className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
      >
        Tooltip on bottom
        <div className="tooltip-arrow" data-popper-arrow="" />
      </div>
      {/* Show tooltip on left */}
      {" "}
      <button
        data-tooltip-target="tooltip-left"
        data-tooltip-placement="left"
        type="button"
        className="ms-3 mb-2 md:mb-0 text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        Tooltip left
      </button>
      <div
        id="tooltip-left"
        role="tooltip"
        className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
      >
        Tooltip on left
        <div className="tooltip-arrow" data-popper-arrow="" />
      </div>
    </FlowbiteScope>
  )
}
