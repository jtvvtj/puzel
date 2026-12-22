import type { CSSProperties } from "react"

export interface LoaderRadwakhalil22SpottyPug7Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderRadwakhalil22SpottyPug7({ text = "loading..", className }: LoaderRadwakhalil22SpottyPug7Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-radwakhalil22-spotty-pug-7 " + className : "puzel-uiverse-loader-radwakhalil22-spotty-pug-7"}
      style={{ display: "contents" }}
    >
      <div className="cube div">
        <div className="top div" />
        <div className="div">
          <span className="span" style={{ "--i": "0" } as CSSProperties}>
            <p>{text}</p>
            <p>loading..</p>
          </span>
          {" "}
          <span className="span" style={{ "--i": "1" } as CSSProperties}>
            <p>loading..</p>
            <p>loading..</p>
          </span>
          {" "}
          <span className="span" style={{ "--i": "2" } as CSSProperties}>
            <p>loading..</p>
            <p>loading..</p>
          </span>
          {" "}
          <span className="span" style={{ "--i": "3" } as CSSProperties}>
            <p>loading..</p>
            <p>loading..</p>
          </span>
        </div>
      </div>
    </div>
  )
}
