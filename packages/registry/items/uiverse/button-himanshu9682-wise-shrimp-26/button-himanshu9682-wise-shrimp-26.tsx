export interface ButtonHimanshu9682WiseShrimp26Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonHimanshu9682WiseShrimp26({ text = "ENTRY", className }: ButtonHimanshu9682WiseShrimp26Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-himanshu9682-wise-shrimp-26 " + className : "puzel-uiverse-button-himanshu9682-wise-shrimp-26"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <a href="#" className="button type--C">
          <div className="button__line" />
          <div className="button__line" />
          <span className="button__text">{text}</span>
          <div className="button__drow1" />
          <div className="button__drow2" />
        </a>
      </div>
    </div>
  )
}
