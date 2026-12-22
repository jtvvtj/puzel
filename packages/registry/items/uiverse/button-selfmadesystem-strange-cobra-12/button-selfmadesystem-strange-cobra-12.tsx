export interface ButtonSelfmadesystemStrangeCobra12Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSelfmadesystemStrangeCobra12({ text = "Start Coding", className }: ButtonSelfmadesystemStrangeCobra12Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-selfmadesystem-strange-cobra-12 " + className : "puzel-uiverse-button-selfmadesystem-strange-cobra-12"}
      style={{ display: "contents" }}
    >
      <a className="codepen-button"><span>{text}</span></a>
    </div>
  )
}
