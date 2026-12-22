export interface FormYaya12085ShortTurtle53Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormYaya12085ShortTurtle53({ text = "Submit", className }: FormYaya12085ShortTurtle53Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-yaya12085-short-turtle-53 " + className : "puzel-uiverse-form-yaya12085-short-turtle-53"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <p className="title">Register</p>
        <p className="message">Signup now and get full access to our app.</p>
        <div className="flex">
          <label>
            <input required placeholder="" type="text" className="input" />
            {" "}
            <span>Firstname</span>
          </label>
          {" "}
          <label>
            <input required placeholder="" type="text" className="input" />
            {" "}
            <span>Lastname</span>
          </label>
        </div>
        <label>
          <input required placeholder="" type="email" className="input" />
          {" "}
          <span>Email</span>
        </label>
        {" "}
        <label>
          <input required placeholder="" type="password" className="input" />
          {" "}
          <span>Password</span>
        </label>
        {" "}
        <label>
          <input required placeholder="" type="password" className="input" />
          {" "}
          <span>Confirm password</span>
        </label>
        {" "}
        <button className="submit">{text}</button>
        <p className="signin">Already have an acount ? <a href="#">Signin</a></p>
      </form>
    </div>
  )
}
