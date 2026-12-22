import type { CSSProperties } from "react"

export interface ButtonTarantino421FastGoose21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonTarantino421FastGoose21({ text = "LISTEN", className }: ButtonTarantino421FastGoose21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-tarantino421-fast-goose-21 " + className : "puzel-uiverse-button-tarantino421-fast-goose-21"}
      style={{ display: "contents" }}
    >
      <div className="box">
        <button className="button">{text}</button>
        <div className="music">
          <span className="soundwave" style={{ "--i": "12" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "31" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "25" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "18" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "11" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "23" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "16" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "34" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "19" } as CSSProperties} />
          {" "}
          <span className="soundwave" style={{ "--i": "14" } as CSSProperties} />
        </div>
      </div>
    </div>
  )
}
