export interface ButtonNkhlrjrsHungryPig21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonNkhlrjrsHungryPig21({ text = "Schedule a Call", className }: ButtonNkhlrjrsHungryPig21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-nkhlrjrs-hungry-pig-21 " + className : "puzel-uiverse-button-nkhlrjrs-hungry-pig-21"}
      style={{ display: "contents" }}
    >
      <a className="schedule-button" href="https://www.linkedin.com/in/nkhlrjrs/">
        {text}
        {" "}
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="arrow">
          <path fill="none" d="M0 0h24v24H0z" />
          <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
        </svg>
      </a>
    </div>
  )
}
