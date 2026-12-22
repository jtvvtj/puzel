export interface LoaderAbrahamcalsinHotLionfish16Props {
  /** Clase CSS */
  className?: string
}

export function LoaderAbrahamcalsinHotLionfish16({ className }: LoaderAbrahamcalsinHotLionfish16Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-abrahamcalsin-hot-lionfish-16 " + className : "puzel-uiverse-loader-abrahamcalsin-hot-lionfish-16"}
      style={{ display: "contents" }}
    >
      <div className="jelly-triangle">
        <div className="jelly-triangle__dot" />
        <div className="jelly-triangle__traveler" />
      </div>
      <svg width="0" height="0" className="jelly-maker">
        <defs>
          <filter id="uib-jelly-triangle-ooze">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7.3" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="ooze"
            />
            <feBlend in="SourceGraphic" in2="ooze" />
          </filter>
        </defs>
      </svg>
    </div>
  )
}
