export interface InputVijinvMeanGoose92Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputVijinvMeanGoose92({ text = "Username", className }: InputVijinvMeanGoose92Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-vijinv-mean-goose-92 " + className : "puzel-uiverse-input-vijinv-mean-goose-92"}
      style={{ display: "contents" }}
    >
      <div className="inputbox"><input required type="text" /> <span>{text}</span> <i /></div>
    </div>
  )
}
