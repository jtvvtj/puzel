export interface NotificationAhmed150upTerribleShrimp45Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationAhmed150upTerribleShrimp45({ text = "Level Up!", className }: NotificationAhmed150upTerribleShrimp45Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-ahmed150up-terrible-shrimp-45 " + className : "puzel-uiverse-notification-ahmed150up-terrible-shrimp-45"}
      style={{ display: "contents" }}
    >
      <div className="notification">
        <svg viewBox="0 0 200 200">
          <path
            id="star"
            d="M100,25 L129,79 L186,79 L139,119 L158,173 L100,137 L42,173 L61,119 L14,79 L71,79 z"
          />
          <text x="50%" y="50%" textAnchor="middle" alignmentBaseline="central">{text}</text>
        </svg>
      </div>
    </div>
  )
}
