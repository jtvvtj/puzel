export interface FormMrRoyAltFatKangaroo51Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormMrRoyAltFatKangaroo51({ text = "Sign up", className }: FormMrRoyAltFatKangaroo51Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-mr-roy-alt-fat-kangaroo-51 " + className : "puzel-uiverse-form-mr-roy-alt-fat-kangaroo-51"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <span className="signup">Sign Up</span>
        {" "}
        <input type="email" placeholder="Email address" className="form--input" />
        {" "}
        <input type="password" placeholder="Password" className="form--input" />
        {" "}
        <input type="password" placeholder="Confirm password" className="form--input" />
        <div className="form--marketing">
          <input id="okayToEmail" type="checkbox" />
          {" "}
          <label htmlFor="okayToEmail" className="checkbox">I want to join the newsletter</label>
        </div>
        <button className="form--submit">{text}</button>
      </form>
    </div>
  )
}
