export interface LoaderIliasman2TenderBulldog74Props {
  /** Clase CSS */
  className?: string
}

export function LoaderIliasman2TenderBulldog74({ className }: LoaderIliasman2TenderBulldog74Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-iliasman2-tender-bulldog-74 " + className : "puzel-uiverse-loader-iliasman2-tender-bulldog-74"}
      style={{ display: "contents" }}
    >
      <div className="lamp">
        <div className="glass">
          <div className="lava">
            <div className="blob" />
            <div className="blob" />
            <div className="blob" />
            <div className="blob top" />
            <div className="blob bottom" />
          </div>
        </div>
      </div>
      <svg xmlns="http://www.w3.org/2000/svg" version="1.1">
        <defs>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>
    </div>
  )
}
