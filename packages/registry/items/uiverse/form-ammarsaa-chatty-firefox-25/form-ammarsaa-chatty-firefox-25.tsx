export interface FormAmmarsaaChattyFirefox25Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAmmarsaaChattyFirefox25({ text = "Submit", className }: FormAmmarsaaChattyFirefox25Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-ammarsaa-chatty-firefox-25 " + className : "puzel-uiverse-form-ammarsaa-chatty-firefox-25"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <p className="title">Register</p>
        <p className="message">Signup now and get full access to our app.</p>
        <div className="flex">
          <label>
            <input className="input" type="text" placeholder="" required />
            {" "}
            <span>Firstname</span>
          </label>
          {" "}
          <label>
            <input className="input" type="text" placeholder="" required />
            {" "}
            <span>Lastname</span>
          </label>
        </div>
        <label>
          <input className="input" type="email" placeholder="" required />
          {" "}
          <span>Email</span>
        </label>
        {" "}
        <label>
          <input className="input" type="password" placeholder="" required />
          {" "}
          <span>Password</span>
        </label>
        {" "}
        <label>
          <input className="input" type="password" placeholder="" required />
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
