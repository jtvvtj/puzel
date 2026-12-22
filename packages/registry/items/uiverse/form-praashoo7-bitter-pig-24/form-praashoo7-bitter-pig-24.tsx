export interface FormPraashoo7BitterPig24Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormPraashoo7BitterPig24({ text = "Submit", className }: FormPraashoo7BitterPig24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-praashoo7-bitter-pig-24 " + className : "puzel-uiverse-form-praashoo7-bitter-pig-24"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <p className="heading">LOGIN</p>
        <input placeholder="Username" className="input" type="text" />
        {" "}
        <input placeholder="Password" className="input" type="password" />
        {" "}
        <button className="btn">{text}</button>
      </form>
    </div>
  )
}
