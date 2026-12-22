export interface FormPraashoo7ShortHorse99Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormPraashoo7ShortHorse99({ text = "Submit", className }: FormPraashoo7ShortHorse99Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-praashoo7-short-horse-99 " + className : "puzel-uiverse-form-praashoo7-short-horse-99"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <p className="heading">Login</p>
        <input className="input" placeholder="Username" type="text" />
        {" "}
        <input className="input" placeholder="Password" type="text" />
        {" "}
        <button className="btn">{text}</button>
      </form>
    </div>
  )
}
