export interface TextFontWeightProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextFontWeight({ text = "Aa", className }: TextFontWeightProps) {
  return (
    <div className={className ? "flex items-center space-x-8 rtl:space-x-reverse " + className : "flex items-center space-x-8 rtl:space-x-reverse"}>
      <p className="text-4xl font-thin text-gray-900 dark:text-white">{text}</p>
      <p className="text-4xl text-gray-900 font-extralight dark:text-white">Aa</p>
      <p className="text-4xl text-gray-900 dark:text-white">Aa</p>
      <p className="text-4xl font-normal text-gray-900 dark:text-white">Aa</p>
      <p className="text-4xl font-medium text-gray-900 dark:text-white">Aa</p>
      <p className="text-4xl font-semibold text-gray-900 dark:text-white">Aa</p>
      <p className="text-4xl font-bold text-gray-900 dark:text-white">Aa</p>
      <p className="text-4xl font-extrabold text-gray-900 dark:text-white">Aa</p>
      <p className="text-4xl font-black text-gray-900 dark:text-white">Aa</p>
    </div>
  )
}
