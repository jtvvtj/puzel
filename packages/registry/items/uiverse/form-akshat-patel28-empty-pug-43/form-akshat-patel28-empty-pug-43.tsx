export interface FormAkshatPatel28EmptyPug43Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAkshatPatel28EmptyPug43({ text = "Continue", className }: FormAkshatPatel28EmptyPug43Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-akshat-patel28-empty-pug-43 " + className : "puzel-uiverse-form-akshat-patel28-empty-pug-43"}
      style={{ display: "contents" }}
    >
      <div className="form-container">
        <form onSubmit={(e) => e.preventDefault()} className="form">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="lock-icon"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            strokeWidth="0"
            fill="currentColor"
            stroke="currentColor"
          >
            <path d="M12 2C9.243 2 7 4.243 7 7v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7c0-2.757-2.243-5-5-5zM9 7c0-1.654 1.346-3 3-3s3 1.346 3 3v3H9V7zm4 10.723V20h-2v-2.277a1.993 1.993 0 0 1 .567-3.677A2.001 2.001 0 0 1 14 16a1.99 1.99 0 0 1-1 1.723z" />
          </svg>
          {" "}
          <input className="toggle-input" id="toggle-checkbox" type="checkbox" />
          <p className="form-title">Welcome back</p>
          <p className="form-sub-title">Glad to see you again Login to your account below.</p>
          <div className="login-card">
            <div className="field-container">
              <input placeholder="" className="input" type="email" />
              {" "}
              <span className="placeholder">Email</span>
            </div>
            <button className="btn" type="button">
              <label className="btn-label" htmlFor="toggle-checkbox">{text}</label>
            </button>
          </div>
          <div className="password-card">
            <div className="field-container">
              <input placeholder="" className="input" type="password" />
              {" "}
              <span className="placeholder">Password</span>
            </div>
            <button className="btn" type="button">
              <label className="btn-label" htmlFor="toggle-checkbox">Login</label>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
