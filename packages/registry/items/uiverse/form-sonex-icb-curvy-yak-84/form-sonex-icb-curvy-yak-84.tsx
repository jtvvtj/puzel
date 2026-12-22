export interface FormSonexIcbCurvyYak84Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormSonexIcbCurvyYak84({ text = "SUBSCRIBE", className }: FormSonexIcbCurvyYak84Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-sonex-icb-curvy-yak-84 " + className : "puzel-uiverse-form-sonex-icb-curvy-yak-84"}
      style={{ display: "contents" }}
    >
      <div className="form">
        <input placeholder="Email Address" className="input" type="text" />
        <div className="btn">{text}</div>
      </div>
    </div>
  )
}
