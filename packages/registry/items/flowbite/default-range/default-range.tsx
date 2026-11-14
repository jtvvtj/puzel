export interface DefaultRangeProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DefaultRange({ text = "Default range", className }: DefaultRangeProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <label
        htmlFor="default-range"
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
      >
        {text}
      </label>
      {" "}
      <input
        id="default-range"
        type="range"
        defaultValue="50"
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
      />
    </div>
  )
}
