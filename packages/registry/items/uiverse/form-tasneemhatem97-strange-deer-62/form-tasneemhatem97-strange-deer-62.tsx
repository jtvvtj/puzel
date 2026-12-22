export interface FormTasneemhatem97StrangeDeer62Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormTasneemhatem97StrangeDeer62({ text = "Sign up", className }: FormTasneemhatem97StrangeDeer62Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-tasneemhatem97-strange-deer-62 " + className : "puzel-uiverse-form-tasneemhatem97-strange-deer-62"}
      style={{ display: "contents" }}
    >
      <div className="body">
        <div className="container">
          <form onSubmit={(e) => e.preventDefault()}>
            <div className="head">
              <span>Sign up</span>
              <p>Create a free account with your email.</p>
            </div>
            <div className="inputs">
              <input type="text" placeholder="Full Name" />
              {" "}
              <input type="email" placeholder="Email" />
              {" "}
              <input type="password" placeholder="Password" />
            </div>
            <button>{text}</button>
          </form>
          <div className="form-footer"><p>Have an account? <a href="#">Log in</a></p></div>
        </div>
      </div>
    </div>
  )
}
