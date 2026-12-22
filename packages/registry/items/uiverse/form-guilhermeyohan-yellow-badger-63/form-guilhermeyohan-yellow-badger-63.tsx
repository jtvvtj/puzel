export interface FormGuilhermeyohanYellowBadger63Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormGuilhermeyohanYellowBadger63({ text = "Clear", className }: FormGuilhermeyohanYellowBadger63Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-guilhermeyohan-yellow-badger-63 " + className : "puzel-uiverse-form-guilhermeyohan-yellow-badger-63"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <label className="lb" htmlFor="nome">Name:</label>
        {" "}
        <input name="nome" id="nome" type="text" className="infos" />
        {" "}
        <label htmlFor="email" className="lb">E-mail:</label>
        {" "}
        <input name="email" id="email" type="email" className="infos" />
        {" "}
        <label htmlFor="data" className="lb">Date:</label>
        {" "}
        <input name="data" id="data" type="date" className="infos" />
        {" "}
        <button id="send" type="submit">Send</button>
        {" "}
        <button id="limpar" type="reset">{text}</button>
      </form>
    </div>
  )
}
