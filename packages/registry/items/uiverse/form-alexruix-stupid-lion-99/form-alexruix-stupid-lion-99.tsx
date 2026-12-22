export interface FormAlexruixStupidLion99Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAlexruixStupidLion99({ text = "Register", className }: FormAlexruixStupidLion99Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-alexruix-stupid-lion-99 " + className : "puzel-uiverse-form-alexruix-stupid-lion-99"}
      style={{ display: "contents" }}
    >
      <div className="main">
        <input type="checkbox" id="chk" aria-hidden="true" />
        <div className="login">
          <form onSubmit={(e) => e.preventDefault()} className="form">
            <label htmlFor="chk" aria-hidden="true">Log in</label>
            {" "}
            <input className="input" type="email" name="email" placeholder="Email" required />
            {" "}
            <input className="input" type="password" name="pswd" placeholder="Password" required />
            {" "}
            <button>Log in</button>
          </form>
        </div>
        <div className="register">
          <form onSubmit={(e) => e.preventDefault()} className="form">
            <label htmlFor="chk" aria-hidden="true">Register</label>
            {" "}
            <input className="input" type="text" name="txt" placeholder="Username" required />
            {" "}
            <input className="input" type="email" name="email" placeholder="Email" required />
            {" "}
            <input className="input" type="password" name="pswd" placeholder="Password" required />
            {" "}
            <button>{text}</button>
          </form>
        </div>
      </div>
    </div>
  )
}
