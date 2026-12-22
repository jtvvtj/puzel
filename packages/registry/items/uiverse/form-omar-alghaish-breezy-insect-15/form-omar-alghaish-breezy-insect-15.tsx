export interface FormOmarAlghaishBreezyInsect15Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormOmarAlghaishBreezyInsect15({ text = "forget password?", className }: FormOmarAlghaishBreezyInsect15Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-omar-alghaish-breezy-insect-15 " + className : "puzel-uiverse-form-omar-alghaish-breezy-insect-15"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <p className="login">Log in to Twitter</p>
        <div className="inputContainer">
          <input type="button" value="next" className="submit" />
          {" "}
          <input placeholder="phone or email or username" type="text" className="fInput email" />
          {" "}
          <input placeholder="Enter your password" type="text" className="fInput pass" />
        </div>
        <button className="forget">{text}</button>
        <div className="con"><p>don't have account?&nbsp;</p><a href="#">sign in</a></div>
      </form>
    </div>
  )
}
