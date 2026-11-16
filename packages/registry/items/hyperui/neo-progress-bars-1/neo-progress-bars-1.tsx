export interface NeoProgressBars1Props {
  /** Clase CSS */
  className?: string
}

export function NeoProgressBars1({ className }: NeoProgressBars1Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <div
        role="progressbar"
        aria-valuenow={25}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progress"
      >
        <div className="w-full border-2 border-black bg-white p-1 shadow-[2px_2px_0_0] shadow-black dark:border-white dark:bg-gray-900 dark:shadow-white">
          <div className="h-3 bg-black dark:bg-white" style={{ width: "25%" }} />
        </div>
      </div>
    </div>
  )
}
