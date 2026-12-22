export interface CardMuhammadhasannHeavySkunk16Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardMuhammadhasannHeavySkunk16({ text = "Get pro now", className }: CardMuhammadhasannHeavySkunk16Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-muhammadhasann-heavy-skunk-16 " + className : "puzel-uiverse-card-muhammadhasann-heavy-skunk-16"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <span className="title">
          Pro
          <p className="pricing">$8 <span className="pricing-time">/ month</span></p>
          <span className="sub-title">
            Everything on Basic plus:
            <ul className="list">
              <li className="list-item"><span className="check">✓</span> Feature</li>
              <li className="list-item"><span className="check">✓</span> Feature</li>
              <li className="list-item"><span className="check">✓</span> Feature</li>
              <li className="list-item"><span className="check">✓</span> Feature</li>
              <li className="list-item"><span className="check">✓</span> Feature</li>
            </ul>
            <button className="button"><span className="text-button">{text}</span></button>
          </span>
        </span>
      </div>
    </div>
  )
}
