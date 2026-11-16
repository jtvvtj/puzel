export interface RangeDisabledProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RangeDisabled({ text = "Default range", className }: RangeDisabledProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <label
        htmlFor="disabled-range"
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
      >
        {text}
      </label>
      {" "}
      <input
        id="disabled-range"
        type="range"
        defaultValue="50"
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
        disabled
      />
    </div>
  )
}
