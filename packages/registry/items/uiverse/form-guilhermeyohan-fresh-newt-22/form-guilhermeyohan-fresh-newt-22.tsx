export interface FormGuilhermeyohanFreshNewt22Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormGuilhermeyohanFreshNewt22({ text = "SUBSCRIBE", className }: FormGuilhermeyohanFreshNewt22Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-guilhermeyohan-fresh-newt-22 " + className : "puzel-uiverse-form-guilhermeyohan-fresh-newt-22"}
      style={{ display: "contents" }}
    >
      <div className="subscribe">
        <p>{text}</p>
        <input placeholder="Your e-mail" className="subscribe-input" name="email" type="email" />
        <br />
        <div className="submit-btn">SUBMIT</div>
      </div>
    </div>
  )
}
