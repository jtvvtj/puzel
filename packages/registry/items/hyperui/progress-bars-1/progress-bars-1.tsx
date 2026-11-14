export interface ProgressBars1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ProgressBars1({ text = "25%", className }: ProgressBars1Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <div
        role="progressbar"
        aria-valuenow={25}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progress"
      >
        <p className="text-sm font-medium text-gray-900">{text}</p>
        <div className="mt-2 h-2 w-full rounded-full bg-gray-200">
          <div className="h-full rounded-full bg-blue-600" style={{ width: "25%" }} />
        </div>
      </div>
    </div>
  )
}
