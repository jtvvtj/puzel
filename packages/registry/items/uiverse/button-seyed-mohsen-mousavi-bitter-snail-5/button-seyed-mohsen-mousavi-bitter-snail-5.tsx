export interface ButtonSeyedMohsenMousaviBitterSnail5Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSeyedMohsenMousaviBitterSnail5({ text = "3D Button", className }: ButtonSeyedMohsenMousaviBitterSnail5Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-seyed-mohsen-mousavi-bitter-snail-5 " + className : "puzel-uiverse-button-seyed-mohsen-mousavi-bitter-snail-5"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
