export interface FormZombie223SoftRabbit58Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormZombie223SoftRabbit58({ text = "submit", className }: FormZombie223SoftRabbit58Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-zombie223-soft-rabbit-58 " + className : "puzel-uiverse-form-zombie223-soft-rabbit-58"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <p>Login</p>
        <div className="group">
          <input required className="main-input" type="text" />
          {" "}
          <span className="highlight-span" />
          {" "}
          <label className="lebal-email">Email</label>
        </div>
        <div className="container-1">
          <div className="group">
            <input required className="main-input" type="text" />
            {" "}
            <span className="highlight-span" />
            {" "}
            <label className="lebal-email">password</label>
          </div>
        </div>
        <button className="submit">{text}</button>
      </form>
    </div>
  )
}
