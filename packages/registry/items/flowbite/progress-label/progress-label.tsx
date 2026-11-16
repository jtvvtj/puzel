export interface ProgressLabelProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ProgressLabel({ text = "45%", className }: ProgressLabelProps) {
  return (
    <div className={className ? "w-full bg-gray-200 rounded-full dark:bg-gray-700 " + className : "w-full bg-gray-200 rounded-full dark:bg-gray-700"}>
      <div
        className="bg-blue-600 text-xs font-medium text-blue-100 text-center p-0.5 leading-none rounded-full"
        style={{ width: "45%" }}
      >
        {text}
      </div>
    </div>
  )
}
