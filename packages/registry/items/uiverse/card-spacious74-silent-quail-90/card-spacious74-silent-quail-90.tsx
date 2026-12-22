export interface CardSpacious74SilentQuail90Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSpacious74SilentQuail90({ text = "Hello MackBook", className }: CardSpacious74SilentQuail90Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-spacious74-silent-quail-90 " + className : "puzel-uiverse-card-spacious74-silent-quail-90"}
      style={{ display: "contents" }}
    >
      <div className="laptop">
        <div className="screen"><div className="header" /><div className="text">{text}</div></div>
        <div className="keyboard" />
      </div>
    </div>
  )
}
