export interface ButtonDisabledProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonDisabled({ text = "Disabled button", className }: ButtonDisabledProps) {
  return (
    <button
      type="button"
      className={className ? "text-white bg-blue-400 dark:bg-blue-500 cursor-not-allowed font-medium rounded-lg text-sm px-5 py-2.5 text-center " + className : "text-white bg-blue-400 dark:bg-blue-500 cursor-not-allowed font-medium rounded-lg text-sm px-5 py-2.5 text-center"}
      disabled
    >
      {text}
    </button>
  )
}
