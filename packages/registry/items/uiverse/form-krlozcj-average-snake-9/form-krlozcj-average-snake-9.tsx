export interface FormKrlozcjAverageSnake9Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormKrlozcjAverageSnake9({ text = "Sign Up", className }: FormKrlozcjAverageSnake9Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-krlozcj-average-snake-9 " + className : "puzel-uiverse-form-krlozcj-average-snake-9"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <input id="register_toggle" type="checkbox" />
        <div className="slider">
          <form onSubmit={(e) => e.preventDefault()} className="form">
            <span className="title">Login</span>
            <div className="form_control">
              <input required className="input" type="text" />
              {" "}
              <label className="label">Username</label>
            </div>
            <div className="form_control">
              <input required className="input" type="password" />
              {" "}
              <label className="label">Password</label>
            </div>
            <button>Login</button>
            {" "}
            <span className="bottom_text">
              Don't have an account?{" "}
              <label className="swtich" htmlFor="register_toggle">Sign Up</label>
            </span>
          </form>
          <form onSubmit={(e) => e.preventDefault()} className="form">
            <span className="title">Sign Up</span>
            <div className="form_control">
              <input required className="input" type="text" />
              {" "}
              <label className="label">Username</label>
            </div>
            <div className="form_control">
              <input required className="input" type="email" />
              {" "}
              <label className="label">Email</label>
            </div>
            <div className="form_control">
              <input required className="input" type="password" />
              {" "}
              <label className="label">Password</label>
            </div>
            <button>{text}</button>
            {" "}
            <span className="bottom_text">
              Already have an account?{" "}
              <label className="swtich" htmlFor="register_toggle">Sign In</label>
            </span>
          </form>
        </div>
      </div>
    </div>
  )
}
