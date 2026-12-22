export interface LoaderG4b413lLovelyKangaroo88Props {
  /** Clase CSS */
  className?: string
}

export function LoaderG4b413lLovelyKangaroo88({ className }: LoaderG4b413lLovelyKangaroo88Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-g4b413l-lovely-kangaroo-88 " + className : "puzel-uiverse-loader-g4b413l-lovely-kangaroo-88"}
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
