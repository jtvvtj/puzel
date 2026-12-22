export interface ButtonLucaasbreQuietBat17Props {
  /** Clase CSS */
  className?: string
}

export function ButtonLucaasbreQuietBat17({ className }: ButtonLucaasbreQuietBat17Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-lucaasbre-quiet-bat-17 " + className : "puzel-uiverse-button-lucaasbre-quiet-bat-17"}
      style={{ display: "contents" }}
    >
      <button>
        <span className="button-text" />
        {" "}
        <span className="animation">
          <span className="paper-wrapper"><span className="paper" /></span>
          {" "}
          <span className="shredded-wrapper"><span className="shredded" /></span>
          {" "}
          <span className="lid" />
          {" "}
          <span className="can"><span className="filler" /></span>
        </span>
      </button>
    </div>
  )
}
