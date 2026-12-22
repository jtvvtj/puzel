export interface NotificationJyefu013UnluckyBird53Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationJyefu013UnluckyBird53({ text = "New Level Unlocked!", className }: NotificationJyefu013UnluckyBird53Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-jyefu013-unlucky-bird-53 " + className : "puzel-uiverse-notification-jyefu013-unlucky-bird-53"}
      style={{ display: "contents" }}
    >
      <button className="btn">
        <span className="default-text">{text}</span>
        {" "}
        <span className="hover-text">Congrats!</span>
      </button>
    </div>
  )
}
