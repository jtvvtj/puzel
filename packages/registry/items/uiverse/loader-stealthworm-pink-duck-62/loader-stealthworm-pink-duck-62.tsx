export interface LoaderStealthwormPinkDuck62Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderStealthwormPinkDuck62({ text = "loading...", className }: LoaderStealthwormPinkDuck62Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-stealthworm-pink-duck-62 " + className : "puzel-uiverse-loader-stealthworm-pink-duck-62"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <div className="blackhole">
          <div className="blackhole-circle" />
          <div className="blackhole-disc" />
        </div>
        <div className="curve">
          <svg viewBox="0 0 500 500">
            <path
              id="loading"
              d="M73.2,148.6c4-6.1,65.5-96.8,178.6-95.6c111.3,1.2,170.8,90.3,175.1,97"
            />
            <text width="500"><textPath xlinkHref="#loading">{text}</textPath></text>
          </svg>
        </div>
      </div>
    </div>
  )
}
