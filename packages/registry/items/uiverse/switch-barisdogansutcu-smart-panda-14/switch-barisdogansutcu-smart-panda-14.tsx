export interface SwitchBarisdogansutcuSmartPanda14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchBarisdogansutcuSmartPanda14({ text = "Added to Favorites", className }: SwitchBarisdogansutcuSmartPanda14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-barisdogansutcu-smart-panda-14 " + className : "puzel-uiverse-switch-barisdogansutcu-smart-panda-14"}
      style={{ display: "contents" }}
    >
      <input
        type="checkbox"
        defaultChecked
        id="favorite"
        name="favorite-checkbox"
        value="favorite-button"
      />
      <label htmlFor="favorite" className="container">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="feather feather-heart"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <div className="action">
          <span className="option-1">Add to Favorites</span>
          {" "}
          <span className="option-2">{text}</span>
        </div>
      </label>
    </div>
  )
}
