export interface InputLucaasbreBlueApe11Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputLucaasbreBlueApe11({ text = "Type here", className }: InputLucaasbreBlueApe11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-lucaasbre-blue-ape-11 " + className : "puzel-uiverse-input-lucaasbre-blue-ape-11"}
      style={{ display: "contents" }}
    >
      <div className="input-group">
        <input
          className="input-text"
          name="text"
          type="text"
          placeholder="Type here"
          autoComplete="off"
        />
        {" "}
        <label className="input-text-label" htmlFor="text">{text}</label>
      </div>
    </div>
  )
}
