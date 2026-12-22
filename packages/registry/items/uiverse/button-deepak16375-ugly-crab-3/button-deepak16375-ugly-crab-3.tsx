export interface ButtonDeepak16375UglyCrab3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonDeepak16375UglyCrab3({ text = "Hover me!", className }: ButtonDeepak16375UglyCrab3Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-deepak16375-ugly-crab-3 " + className : "puzel-uiverse-button-deepak16375-ugly-crab-3"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
