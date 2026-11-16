export interface DefaultListGroupProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DefaultListGroup({ text = "Settings", className }: DefaultListGroupProps) {
  return (
    <ul className={className ? "w-48 text-sm font-medium text-gray-900 bg-white border border-gray-200 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white " + className : "w-48 text-sm font-medium text-gray-900 bg-white border border-gray-200 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"}>
      <li className="w-full px-4 py-2 border-b border-gray-200 rounded-t-lg dark:border-gray-600">
        Profile
      </li>
      <li className="w-full px-4 py-2 border-b border-gray-200 dark:border-gray-600">{text}</li>
      <li className="w-full px-4 py-2 border-b border-gray-200 dark:border-gray-600">Messages</li>
      <li className="w-full px-4 py-2 rounded-b-lg">Download</li>
    </ul>
  )
}
