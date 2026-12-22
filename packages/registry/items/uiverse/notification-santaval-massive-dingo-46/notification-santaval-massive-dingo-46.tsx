export interface NotificationSantavalMassiveDingo46Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationSantavalMassiveDingo46({ text = "Next Level", className }: NotificationSantavalMassiveDingo46Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-santaval-massive-dingo-46 " + className : "puzel-uiverse-notification-santaval-massive-dingo-46"}
      style={{ display: "contents" }}
    >
      <div className="bannerContainer">
        <div className="banner">
          <div className="loader loader1" />
          <div className="loader loader2" />
          <div className="loader loader3" />
          <div className="loader mainCard">
            <svg id="svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512">
              <path
                fill="#393E41"
                d="M192 64C86 64 0 150 0 256S86 448 192 448H448c106 0 192-86 192-192s-86-192-192-192H192zM496 248c-22.1 0-40-17.9-40-40s17.9-40 40-40s40 17.9 40 40s-17.9 40-40 40zm-24 56c0 22.1-17.9 40-40 40s-40-17.9-40-40s17.9-40 40-40s40 17.9 40 40zM168 200c0-13.3 10.7-24 24-24s24 10.7 24 24v32h32c13.3 0 24 10.7 24 24s-10.7 24-24 24H216v32c0 13.3-10.7 24-24 24s-24-10.7-24-24V280H136c-13.3 0-24-10.7-24-24s10.7-24 24-24h32V200z"
              />
            </svg>
            {" "}
            <span>Well done</span>
            {" "}
            <svg id="svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512">
              <path
                fill="#393E41"
                d="M192 64C86 64 0 150 0 256S86 448 192 448H448c106 0 192-86 192-192s-86-192-192-192H192zM496 248c-22.1 0-40-17.9-40-40s17.9-40 40-40s40 17.9 40 40s-17.9 40-40 40zm-24 56c0 22.1-17.9 40-40 40s-40-17.9-40-40s17.9-40 40-40s40 17.9 40 40zM168 200c0-13.3 10.7-24 24-24s24 10.7 24 24v32h32c13.3 0 24 10.7 24 24s-10.7 24-24 24H216v32c0 13.3-10.7 24-24 24s-24-10.7-24-24V280H136c-13.3 0-24-10.7-24-24s10.7-24 24-24h32V200z"
              />
            </svg>
            <div className="loader secondCard"><span>{text}</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}
