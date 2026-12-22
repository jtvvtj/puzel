export interface NotificationMazonthemoonCurvyMole83Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationMazonthemoonCurvyMole83({ text = "New level", className }: NotificationMazonthemoonCurvyMole83Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-mazonthemoon-curvy-mole-83 " + className : "puzel-uiverse-notification-mazonthemoon-curvy-mole-83"}
      style={{ display: "contents" }}
    >
      <div className="notification">
        <span className="star">★</span>
        {" "}
        <span className="text">{text}</span>
        {" "}
        <span className="star">★</span>
      </div>
    </div>
  )
}
