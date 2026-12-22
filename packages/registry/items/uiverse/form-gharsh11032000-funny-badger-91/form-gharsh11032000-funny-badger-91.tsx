export interface FormGharsh11032000FunnyBadger91Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormGharsh11032000FunnyBadger91({ text = "Send Email", className }: FormGharsh11032000FunnyBadger91Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-gharsh11032000-funny-badger-91 " + className : "puzel-uiverse-form-gharsh11032000-funny-badger-91"}
      style={{ display: "contents" }}
    >
      <div className="form-container">
        <div className="logo-container">Forgot Password</div>
        <form onSubmit={(e) => e.preventDefault()} className="form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            {" "}
            <input type="text" id="email" name="email" placeholder="Enter your email" required />
          </div>
          <button className="form-submit-btn" type="submit">{text}</button>
        </form>
        <p className="signup-link">
          Don't have an account?{" "}
          <a href="#" className="signup-link link">Sign up now</a>
        </p>
      </div>
    </div>
  )
}
