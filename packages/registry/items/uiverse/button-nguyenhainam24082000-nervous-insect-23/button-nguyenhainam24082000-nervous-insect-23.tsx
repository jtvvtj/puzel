export interface ButtonNguyenhainam24082000NervousInsect23Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonNguyenhainam24082000NervousInsect23({ text = "EMERGENCY", className }: ButtonNguyenhainam24082000NervousInsect23Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-nguyenhainam24082000-nervous-insect-23 " + className : "puzel-uiverse-button-nguyenhainam24082000-nervous-insect-23"}
      style={{ display: "contents" }}
    >
      <div className="background-button"><button className="button">{text}</button></div>
    </div>
  )
}
