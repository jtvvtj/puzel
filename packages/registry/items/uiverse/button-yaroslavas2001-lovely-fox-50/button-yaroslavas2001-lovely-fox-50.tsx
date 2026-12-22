export interface ButtonYaroslavas2001LovelyFox50Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonYaroslavas2001LovelyFox50({ text = "Flowers", className }: ButtonYaroslavas2001LovelyFox50Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-yaroslavas2001-lovely-fox-50 " + className : "puzel-uiverse-button-yaroslavas2001-lovely-fox-50"}
      style={{ display: "contents" }}
    >
      <button className="btn">
        <div className="wrapper">
          <p className="text">{text}</p>
          <div className="flower flower1">
            <div className="petal one" />
            <div className="petal two" />
            <div className="petal three" />
            <div className="petal four" />
          </div>
          <div className="flower flower2">
            <div className="petal one" />
            <div className="petal two" />
            <div className="petal three" />
            <div className="petal four" />
          </div>
          <div className="flower flower3">
            <div className="petal one" />
            <div className="petal two" />
            <div className="petal three" />
            <div className="petal four" />
          </div>
          <div className="flower flower4">
            <div className="petal one" />
            <div className="petal two" />
            <div className="petal three" />
            <div className="petal four" />
          </div>
          <div className="flower flower5">
            <div className="petal one" />
            <div className="petal two" />
            <div className="petal three" />
            <div className="petal four" />
          </div>
          <div className="flower flower6">
            <div className="petal one" />
            <div className="petal two" />
            <div className="petal three" />
            <div className="petal four" />
          </div>
        </div>
      </button>
    </div>
  )
}
