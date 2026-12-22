export interface CardNa3ar17AfraidBulldog66Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardNa3ar17AfraidBulldog66({ text = "Monday,22 October Saigon", className }: CardNa3ar17AfraidBulldog66Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-na3ar-17-afraid-bulldog-66 " + className : "puzel-uiverse-card-na3ar-17-afraid-bulldog-66"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="deg"><span>Rain</span><p className="number">21 <span>0</span></p></div>
        <div className="date"><p>{text}</p></div>
        <div className="rain">
          <div className="block"><div className="drop" /><div className="drop" /></div>
          <div className="block"><div className="drop" /><div className="drop" /></div>
          <div className="block"><div className="drop" /><div className="drop" /></div>
          <div className="block"><div className="drop" /><div className="drop" /></div>
          <div className="block"><div className="drop" /></div>
        </div>
      </div>
    </div>
  )
}
