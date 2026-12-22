export interface NotificationWittyhydraNervousZebra0Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationWittyhydraNervousZebra0({ text = "Next Level", className }: NotificationWittyhydraNervousZebra0Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-wittyhydra-nervous-zebra-0 " + className : "puzel-uiverse-notification-wittyhydra-nervous-zebra-0"}
      style={{ display: "contents" }}
    >
      <div className="notification">
        <div className="notification-top"><span className="level-up">Level Up!</span></div>
        <div className="notification-bottom">
          <span className="level">Level 5</span>
          {" "}
          <button className="next-level-button">{text}</button>
        </div>
      </div>
    </div>
  )
}
