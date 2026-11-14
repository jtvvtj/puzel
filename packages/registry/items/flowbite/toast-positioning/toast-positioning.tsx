export interface ToastPositioningProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ToastPositioning({ text = "Bottom right positioning.", className }: ToastPositioningProps) {
  return (
    <div className={className ? "relative h-56 " + className : "relative h-56"}>
      <div
        id="toast-top-left"
        className="fixed flex items-center w-full max-w-xs p-4 space-x-4 text-gray-500 bg-white divide-x rtl:divide-x-reverse divide-gray-200 rounded-lg shadow-sm top-5 left-5 dark:text-gray-400 dark:divide-gray-700 dark:bg-gray-800"
        role="alert"
      >
        <div className="text-sm font-normal">Top left positioning.</div>
      </div>
      <div
        id="toast-top-right"
        className="fixed flex items-center w-full max-w-xs p-4 space-x-4 text-gray-500 bg-white divide-x rtl:divide-x-reverse divide-gray-200 rounded-lg shadow-sm top-5 right-5 dark:text-gray-400 dark:divide-gray-700 dark:bg-gray-800"
        role="alert"
      >
        <div className="text-sm font-normal">Top right positioning.</div>
      </div>
      <div
        id="toast-bottom-right"
        className="fixed flex items-center w-full max-w-xs p-4 space-x-4 text-gray-500 bg-white divide-x rtl:divide-x-reverse divide-gray-200 rounded-lg shadow-sm right-5 bottom-5 dark:text-gray-400 dark:divide-gray-700 dark:bg-gray-800"
        role="alert"
      >
        <div className="text-sm font-normal">{text}</div>
      </div>
      <div
        id="toast-bottom-left"
        className="fixed flex items-center w-full max-w-xs p-4 space-x-4 text-gray-500 bg-white divide-x rtl:divide-x-reverse divide-gray-200 rounded-lg shadow-sm bottom-5 left-5 dark:text-gray-400 dark:divide-gray-700 dark:bg-gray-800"
        role="alert"
      >
        <div className="text-sm font-normal">Bottom left positioning.</div>
      </div>
    </div>
  )
}
