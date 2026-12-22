export interface ButtonMouadhNDryVampirebat89Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMouadhNDryVampirebat89({ text = "HOVER ME", className }: ButtonMouadhNDryVampirebat89Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mouadh-n-dry-vampirebat-89 " + className : "puzel-uiverse-button-mouadh-n-dry-vampirebat-89"}
      style={{ display: "contents" }}
    >
      <a><div className="buuton">{text}</div><div className="back" /></a>
    </div>
  )
}
