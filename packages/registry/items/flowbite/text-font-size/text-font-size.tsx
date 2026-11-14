export interface TextFontSizeProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextFontSize({ text = "Aa", className }: TextFontSizeProps) {
  return (
    <div className={className ? "flex items-center space-x-4 rtl:space-x-reverse " + className : "flex items-center space-x-4 rtl:space-x-reverse"}>
      <p className="text-xs text-gray-900 dark:text-white">{text}</p>
      <p className="text-sm text-gray-900 dark:text-white">Aa</p>
      <p className="text-base text-gray-900 dark:text-white">Aa</p>
      <p className="text-lg text-gray-900 dark:text-white">Aa</p>
      <p className="text-xl text-gray-900 dark:text-white">Aa</p>
      <p className="text-2xl text-gray-900 dark:text-white">Aa</p>
      <p className="text-3xl text-gray-900 dark:text-white">Aa</p>
      <p className="text-4xl text-gray-900 dark:text-white">Aa</p>
      <p className="text-5xl text-gray-900 dark:text-white">Aa</p>
      <p className="text-6xl text-gray-900 dark:text-white">Aa</p>
      <p className="text-gray-900 text-7xl dark:text-white">Aa</p>
      <p className="text-gray-900 text-8xl dark:text-white">Aa</p>
      <p className="text-gray-900 text-9xl dark:text-white">Aa</p>
    </div>
  )
}
