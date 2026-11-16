export interface Slider2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Slider2({ text = "1", className }: Slider2Props) {
  return (
    <fieldset className={className ? "space-y-1 sm:w-60 text-gray-800 dark:text-gray-100 " + className : "space-y-1 sm:w-60 text-gray-800 dark:text-gray-100"}>
      <input className="w-full accent-violet-600 dark:accent-violet-400" type="range" />
      <div className="flex justify-between px-1" aria-hidden="true">
        <span>{text}</span>
        {" "}
        <span>2</span>
        {" "}
        <span>3</span>
        {" "}
        <span>4</span>
        {" "}
        <span>5</span>
      </div>
    </fieldset>
  )
}
