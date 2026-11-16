export interface CheckboxJkhugerHorribleLion90Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxJkhugerHorribleLion90({ className }: CheckboxJkhugerHorribleLion90Props) {
  return (
    <div
      className={className ? "tgh-uiverse-checkbox-jkhuger-horrible-lion-90 " + className : "tgh-uiverse-checkbox-jkhuger-horrible-lion-90"}
      style={{ display: "contents" }}
    >
      <input id="toggle-heart" type="checkbox" />
      <label htmlFor="toggle-heart" aria-label="like">❤</label>
    </div>
  )
}
