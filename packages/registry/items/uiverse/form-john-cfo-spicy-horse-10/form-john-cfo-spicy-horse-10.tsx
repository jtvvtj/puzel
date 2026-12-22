export interface FormJohnCfoSpicyHorse10Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormJohnCfoSpicyHorse10({ text = "Sign in", className }: FormJohnCfoSpicyHorse10Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-john-cfo-spicy-horse-10 " + className : "puzel-uiverse-form-john-cfo-spicy-horse-10"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <div className="form-title"><span>sign in to your</span></div>
        <div className="title-2"><span>SPACE</span></div>
        <div className="input-container">
          <input className="input-mail" type="email" placeholder="Enter email" />
          {" "}
          <span />
        </div>
        <section className="bg-stars">
          <span className="star" />
          {" "}
          <span className="star" />
          {" "}
          <span className="star" />
          {" "}
          <span className="star" />
        </section>
        <div className="input-container">
          <input className="input-pwd" type="password" placeholder="Enter password" />
        </div>
        <button type="submit" className="submit"><span className="sign-text">{text}</span></button>
        <p className="signup-link">No account? <a href="" className="up">Sign up!</a></p>
      </form>
    </div>
  )
}
