export interface FormMikeandrewdesignerPinkDuck8Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormMikeandrewdesignerPinkDuck8({ text = "Login", className }: FormMikeandrewdesignerPinkDuck8Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-mikeandrewdesigner-pink-duck-8 " + className : "puzel-uiverse-form-mikeandrewdesigner-pink-duck-8"}
      style={{ display: "contents" }}
    >
      <div className="login wrap">
        <div className="h1">{text}</div>
        <input
          pattern="^([a-zA-Z0-9_\-\.]+)@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.)|(([a-zA-Z0-9\-]+\.)+))([a-zA-Z]{2,4}|[0-9]{1,3})(\]?)$"
          placeholder="Email"
          id="email"
          name="email"
          type="text"
        />
        {" "}
        <input placeholder="Password" id="password" name="password" type="password" />
        {" "}
        <input value="Login" className="btn" type="submit" />
      </div>
    </div>
  )
}
