export interface CardNotreal22PopularGecko14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardNotreal22PopularGecko14({ text = "Welcome", className }: CardNotreal22PopularGecko14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-notreal22-popular-gecko-14 " + className : "puzel-uiverse-card-notreal22-popular-gecko-14"}
      style={{ display: "contents" }}
    >
      <div className="card-2">
        <span id="card-2-h1">{text}</span>
        <div className="h1-circle">
          <ul id="h1-circle-ul-1"><li>Easer</li><li>Cheaper</li><li>World Wild</li></ul>
          <ul id="h1-circle-ul-2"><li>Secrets</li><li>Expensive</li><li>World Wild</li></ul>
        </div>
      </div>
    </div>
  )
}
