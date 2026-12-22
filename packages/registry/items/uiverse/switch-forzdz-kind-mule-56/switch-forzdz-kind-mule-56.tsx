export interface SwitchForzdzKindMule56Props {
  /** Clase CSS */
  className?: string
}

export function SwitchForzdzKindMule56({ className }: SwitchForzdzKindMule56Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-forzdz-kind-mule-56 " + className : "puzel-uiverse-switch-forzdz-kind-mule-56"}
      style={{ display: "contents" }}
    >
      <div className="rating">
        <input type="radio" id="star5" name="rating" value="5" />
        {" "}
        <label htmlFor="star5" />
        {" "}
        <input type="radio" id="star4" name="rating" value="4" />
        {" "}
        <label htmlFor="star4" />
        {" "}
        <input type="radio" id="star3" name="rating" value="3" />
        {" "}
        <label htmlFor="star3" />
        {" "}
        <input type="radio" id="star2" name="rating" value="2" />
        {" "}
        <label htmlFor="star2" />
        {" "}
        <input type="radio" id="star1" name="rating" value="1" />
        {" "}
        <label htmlFor="star1" />
      </div>
    </div>
  )
}
