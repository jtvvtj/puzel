import type { CSSProperties } from "react"

export interface LoaderEscannordFastBear97Props {
  /** Clase CSS */
  className?: string
}

export function LoaderEscannordFastBear97({ className }: LoaderEscannordFastBear97Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-escannord-fast-bear-97 " + className : "puzel-uiverse-loader-escannord-fast-bear-97"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <span style={{ "--delay": "1" } as CSSProperties} className="ball" />
        {" "}
        <span style={{ "--delay": "2" } as CSSProperties} className="ball" />
        {" "}
        <span style={{ "--delay": "3" } as CSSProperties} className="ball" />
        {" "}
        <span style={{ "--delay": "4" } as CSSProperties} className="ball" />
        {" "}
        <span style={{ "--delay": "5" } as CSSProperties} className="ball" />
        {" "}
        <span style={{ "--delay": "6" } as CSSProperties} className="ball" />
        {" "}
        <span style={{ "--delay": "7" } as CSSProperties} className="ball" />
        {" "}
        <span style={{ "--delay": "8" } as CSSProperties} className="ball" />
      </div>
    </div>
  )
}
