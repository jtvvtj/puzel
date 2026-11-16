export interface ProgressLabelOutsideProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ProgressLabelOutside({ text = "Flowbite", className }: ProgressLabelOutsideProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <div className="flex justify-between mb-1">
        <span className="text-base font-medium text-blue-700 dark:text-white">{text}</span>
        {" "}
        <span className="text-sm font-medium text-blue-700 dark:text-white">45%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
        <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: "45%" }} />
      </div>
    </div>
  )
}
