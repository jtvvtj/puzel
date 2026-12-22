export interface LoaderG4b413lKindCougar54Props {
  /** Clase CSS */
  className?: string
}

export function LoaderG4b413lKindCougar54({ className }: LoaderG4b413lKindCougar54Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-g4b413l-kind-cougar-54 " + className : "puzel-uiverse-loader-g4b413l-kind-cougar-54"}
      style={{ display: "contents" }}
    >
      <div className="jelly" />
      <svg width="0" height="0" className="jelly-maker">
        <defs>
          <filter id="uib-jelly-ooze">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6.25" result="blur" />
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
