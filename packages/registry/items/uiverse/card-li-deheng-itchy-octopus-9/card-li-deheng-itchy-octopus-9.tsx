export interface CardLiDehengItchyOctopus9Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardLiDehengItchyOctopus9({ text = "10 000", className }: CardLiDehengItchyOctopus9Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-li-deheng-itchy-octopus-9 " + className : "puzel-uiverse-card-li-deheng-itchy-octopus-9"}
      style={{ display: "contents" }}
    >
      <div className="card-conteiner">
        <div className="card-content">
          <div className="card-title">Price <span>Range</span></div>
          <div className="values">
            <div>$<span id="first">735</span></div>
            -
            <div>$<span id="second">6 465</span></div>
          </div>
          <small className="current-range">
            Current Range:
            <div>$<span id="third">7 200</span></div>
          </small>
          <div data-range="#third" data-value-1="#second" data-value-0="#first" className="slider">
            <label className="label-min-value">1</label>
            {" "}
            <label className="label-max-value">{text}</label>
          </div>
          <div className="rangeslider">
            <input
              className="min input-ranges"
              name="range_1"
              type="range"
              min="1"
              max="10000"
              defaultValue="735"
            />
            {" "}
            <input
              className="max input-ranges"
              name="range_1"
              type="range"
              min="1"
              max="10000"
              defaultValue="6465"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
