export interface ButtonTemrevilShaggyDonkey83Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonTemrevilShaggyDonkey83({ text = "Charge & Go", className }: ButtonTemrevilShaggyDonkey83Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-temrevil-shaggy-donkey-83 " + className : "puzel-uiverse-button-temrevil-shaggy-donkey-83"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="b-hover">
          <div className="cir-1 filter" />
          <div className="cir-2 filter" />
          <div className="cir-3 filter" />
          <div className="cir-4 filter" />
          <div className="cir-5 filter" />
          <div className="cir-6 filter" />
        </div>
        {text}
      </button>
    </div>
  )
}
