export interface FormAlexruixTenderBadger50Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAlexruixTenderBadger50({ text = "Sign up", className }: FormAlexruixTenderBadger50Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-alexruix-tender-badger-50 " + className : "puzel-uiverse-form-alexruix-tender-badger-50"}
      style={{ display: "contents" }}
    >
      <div className="form-box">
        <form onSubmit={(e) => e.preventDefault()} className="form">
          <span className="title">Sign up</span>
          {" "}
          <span className="subtitle">Create a free account with your email.</span>
          <div className="form-container">
            <input type="text" className="input" placeholder="Full Name" />
            {" "}
            <input type="email" className="input" placeholder="Email" />
            {" "}
            <input type="password" className="input" placeholder="Password" />
          </div>
          <button>{text}</button>
        </form>
        <div className="form-section"><p>Have an account? <a href="">Log in</a></p></div>
      </div>
    </div>
  )
}
