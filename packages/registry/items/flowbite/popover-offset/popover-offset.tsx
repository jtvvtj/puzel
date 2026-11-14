import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface PopoverOffsetProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function PopoverOffset({ text = "Offset popover", className }: PopoverOffsetProps) {
  return (
    <FlowbiteScope
      className={className ? "flex justify-center pt-32 " + className : "flex justify-center pt-32"}
    >
      <button
        data-popover-target="popover-offset"
        data-popover-offset="30"
        type="button"
        className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        {text}
      </button>
      <div
        data-popover=""
        id="popover-offset"
        role="tooltip"
        className="absolute z-10 invisible inline-block w-64 text-sm text-gray-500 transition-opacity duration-300 bg-white border border-gray-200 rounded-lg shadow-xs opacity-0 dark:text-gray-400 dark:border-gray-600 dark:bg-gray-800"
      >
        <div className="px-3 py-2 bg-gray-100 border-b border-gray-200 rounded-t-lg dark:border-gray-600 dark:bg-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">Popover offset</h3>
        </div>
        <div className="px-3 py-2">
          <p>And here's some amazing content. It's very engaging. Right?</p>
        </div>
        <div data-popper-arrow="" />
      </div>
    </FlowbiteScope>
  )
}
