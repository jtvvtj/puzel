export interface ButtonEmmaxplayRudeYak98Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonEmmaxplayRudeYak98({ text = "Hover Me!", className }: ButtonEmmaxplayRudeYak98Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-emmaxplay-rude-yak-98 " + className : "puzel-uiverse-button-emmaxplay-rude-yak-98"}
      style={{ display: "contents" }}
    >
      <button className="btn">{text}</button>
    </div>
  )
}
