export interface Loader0xnihilismBrownPuma30Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Loader0xnihilismBrownPuma30({ text = "BIG BROTHER IS LOADING", className }: Loader0xnihilismBrownPuma30Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-0xnihilism-brown-puma-30 " + className : "puzel-uiverse-loader-0xnihilism-brown-puma-30"}
      style={{ display: "contents" }}
    >
      <div className="orwellian-container">
        <div className="orwellian-loader">
          <div className="eye"><div className="pupil" /><div className="eyelid" /></div>
          <div className="spotlight" />
          <div className="text">{text}</div>
          <div className="scan-lines" />
          <div className="tv-effect" />
        </div>
      </div>
    </div>
  )
}
