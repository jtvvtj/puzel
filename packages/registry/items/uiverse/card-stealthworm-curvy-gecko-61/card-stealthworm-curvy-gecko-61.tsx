export interface CardStealthwormCurvyGecko61Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardStealthwormCurvyGecko61({ text = "viper viper viper viper", className }: CardStealthwormCurvyGecko61Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-stealthworm-curvy-gecko-61 " + className : "puzel-uiverse-card-stealthworm-curvy-gecko-61"}
      style={{ display: "contents" }}
    >
      <div className="card-border">
        <div className="card-bg">
          <div className="container-logo">
            <div className="logo" />
            <div className="logo-inside"><div className="first" /><div className="second" /></div>
          </div>
          <div id="blur-area" />
          <div className="marquee">
            <div className="marquee__inner" aria-hidden="true">
              <span className="viper">{text}</span>
              {" "}
              <span className="viper">viper viper viper viper</span>
              {" "}
              <span className="viper">viper viper viper viper</span>
            </div>
          </div>
        </div>
        <div className="mist-container"><div className="mist" /></div>
        <strong id="text-ext">Lorem ipsum</strong>
        {" "}
        <strong id="text-border">Lorem ipsum</strong>
      </div>
    </div>
  )
}
