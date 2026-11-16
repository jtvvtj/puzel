export interface ProgressBars3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ProgressBars3({ text = "File Conversion", className }: ProgressBars3Props) {
  return (
    <div className={className ? "mx-auto max-w-md space-y-6 w-full " + className : "mx-auto max-w-md space-y-6 w-full"}>
      <div
        role="progressbar"
        aria-valuenow={25}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby="DownloadLabel"
      >
        <p id="DownloadLabel" className="text-xs font-medium tracking-wide text-gray-700 uppercase">
          Download
        </p>
        <div className="mt-2 h-1 w-full bg-gray-200">
          <div className="h-full bg-blue-600" style={{ width: "25%" }} />
        </div>
        <p className="mt-2 text-xs text-gray-700">1.2 of 3.8 MB</p>
      </div>
      <div
        role="progressbar"
        aria-valuenow={75}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby="FileConversionLabel"
      >
        <p
          id="FileConversionLabel"
          className="text-xs font-medium tracking-wide text-gray-700 uppercase"
        >
          {text}
        </p>
        <div className="mt-2 h-1 w-full bg-gray-200">
          <div className="h-full bg-blue-600" style={{ width: "75%" }} />
        </div>
        <p className="mt-2 text-xs text-gray-700">3/4 files done</p>
      </div>
      <div
        role="progressbar"
        aria-valuenow={100}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby="FileSyncLabel"
      >
        <p id="FileSyncLabel" className="text-xs font-medium tracking-wide text-gray-700 uppercase">
          File Sync
        </p>
        <div className="mt-2 h-1 w-full bg-gray-200">
          <div className="h-full bg-green-600" style={{ width: "100%" }} />
        </div>
        <p className="mt-2 text-xs text-gray-700">Completed</p>
      </div>
    </div>
  )
}
