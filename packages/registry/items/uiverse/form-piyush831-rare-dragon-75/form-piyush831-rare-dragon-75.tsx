export interface FormPiyush831RareDragon75Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormPiyush831RareDragon75({ text = "Log-in", className }: FormPiyush831RareDragon75Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-piyush831-rare-dragon-75 " + className : "puzel-uiverse-form-piyush831-rare-dragon-75"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <div className="flex">
          <div className="login color">Login</div>
          <label className="color">Username :</label>
          {" "}
          <input type="text" className="input" />
          {" "}
          <label className="color">Password :</label>
          {" "}
          <input type="password" className="input" />
          {" "}
          <button className="">{text}</button>
          <br />
          <div className="color align">Don't have account? <span className="span">Sign-Up</span></div>
        </div>
      </form>
    </div>
  )
}
