export interface NeoProgressBars3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NeoProgressBars3({ text = "Updating", className }: NeoProgressBars3Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <div
        role="progressbar"
        aria-valuenow={75}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby="UpdatingLabel"
      >
        <div className="flex justify-between gap-4 text-black dark:text-white">
          <span id="UpdatingLabel" className="text-sm font-semibold">{text}</span>
          {" "}
          <span className="text-sm font-semibold">75%</span>
        </div>
        <div className="mt-2 w-full border-2 border-black bg-white p-1 shadow-[2px_2px_0_0] shadow-black dark:border-white dark:bg-gray-900 dark:shadow-white">
          <div className="h-3 bg-green-600 dark:bg-green-300" style={{ width: "75%" }} />
        </div>
      </div>
    </div>
  )
}
