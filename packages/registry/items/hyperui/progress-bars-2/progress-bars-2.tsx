export interface ProgressBars2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ProgressBars2({ text = "Downloading", className }: ProgressBars2Props) {
  return (
    <div className={className ? "mx-auto max-w-md space-y-6 w-full " + className : "mx-auto max-w-md space-y-6 w-full"}>
      <div
        role="progressbar"
        aria-valuenow={25}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby="UpdatingLabel"
      >
        <div className="flex justify-between gap-4">
          <span id="UpdatingLabel" className="text-sm font-medium text-gray-900">Updating</span>
          {" "}
          <span className="text-sm font-medium text-gray-900">25%</span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-gray-200">
          <div className="h-full rounded-full bg-blue-600" style={{ width: "25%" }} />
        </div>
      </div>
      <div
        role="progressbar"
        aria-valuenow={100}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby="DownloadingLabel"
      >
        <div className="flex justify-between gap-4">
          <span id="DownloadingLabel" className="text-sm font-medium text-gray-900">{text}</span>
          {" "}
          <span className="text-sm font-medium text-gray-900">100%</span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-gray-200">
          <div className="h-full rounded-full bg-green-600" style={{ width: "100%" }} />
        </div>
      </div>
      <div
        role="progressbar"
        aria-valuenow={50}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby="LoadingLabel"
      >
        <div className="flex justify-between gap-4">
          <span id="LoadingLabel" className="text-sm font-medium text-gray-900">Loading</span>
          {" "}
          <span className="text-sm font-medium text-gray-900">50%</span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-gray-200">
          <div className="h-full rounded-full bg-gray-600" style={{ width: "50%" }} />
        </div>
      </div>
    </div>
  )
}
