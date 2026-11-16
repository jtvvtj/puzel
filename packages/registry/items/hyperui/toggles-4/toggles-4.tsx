export interface Toggles4Props {
  /** Clase CSS */
  className?: string
}

export function Toggles4({ className }: Toggles4Props) {
  return (
    <div className={className ? "flex justify-center w-full " + className : "flex justify-center w-full"}>
      <label
        htmlFor="AcceptConditions"
        className="relative block h-8 w-14 rounded-full bg-gray-300 transition-colors [-webkit-tap-highlight-color:transparent] has-checked:bg-blue-500 dark:bg-gray-600 dark:has-checked:bg-blue-600"
      >
        <input type="checkbox" id="AcceptConditions" className="peer sr-only" />
        {" "}
        <span className="absolute inset-y-0 start-0 m-1 size-6 rounded-full bg-gray-300 ring-[6px] ring-white transition-all ring-inset peer-checked:start-8 peer-checked:w-2 peer-checked:bg-white peer-checked:ring-transparent dark:bg-gray-600 dark:ring-gray-900 dark:peer-checked:bg-gray-900" />
      </label>
    </div>
  )
}
