export interface TimelineWithoutIconsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TimelineWithoutIcons({ text = "First Macintosh computer", className }: TimelineWithoutIconsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="timeline">
        <li><div className="timeline-start timeline-box">{text}</div><hr /></li>
        <li><hr /><div className="timeline-end timeline-box">iMac</div><hr /></li>
        <li><hr /><div className="timeline-start timeline-box">iPod</div><hr /></li>
        <li><hr /><div className="timeline-end timeline-box">iPhone</div><hr /></li>
        <li><hr /><div className="timeline-start timeline-box">Apple Watch</div></li>
      </ul>
    </div>
  )
}
