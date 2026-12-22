export interface ButtonPhilibertJfFreshImpala20Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonPhilibertJfFreshImpala20({ text = "ENTRY", className }: ButtonPhilibertJfFreshImpala20Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-philibert-jf-fresh-impala-20 " + className : "puzel-uiverse-button-philibert-jf-fresh-impala-20"}
      style={{ display: "contents" }}
    >
      <a className="button type--A" href="#">
        <div className="button__line" />
        <div className="button__line" />
        <span className="button__text">{text}</span>
        <div className="button__drow1" />
        <div className="button__drow2" />
      </a>
    </div>
  )
}
