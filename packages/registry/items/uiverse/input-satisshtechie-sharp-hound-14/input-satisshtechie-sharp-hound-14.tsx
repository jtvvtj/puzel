export interface InputSatisshtechieSharpHound14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputSatisshtechieSharpHound14({ text = "50px", className }: InputSatisshtechieSharpHound14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-satisshtechie-sharp-hound-14 " + className : "puzel-uiverse-input-satisshtechie-sharp-hound-14"}
      style={{ display: "contents" }}
    >
      <div className="PB-range-slider-div">
        <input
          type="range"
          min="0"
          max="100"
          defaultValue="50"
          className="PB-range-slider"
          id="myRange"
        />
        <p className="PB-range-slidervalue">{text}</p>
      </div>
    </div>
  )
}
