export interface CheckboxBarisdogansutcuWhiteSloth20Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxBarisdogansutcuWhiteSloth20({ className }: CheckboxBarisdogansutcuWhiteSloth20Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-barisdogansutcu-white-sloth-20 " + className : "puzel-uiverse-checkbox-barisdogansutcu-white-sloth-20"}
      style={{ display: "contents" }}
    >
      <div className="volume">
        <input type="checkbox" className="volume-input" />
        <div className="volume-icon">
          <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="volume-svg"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
        </div>
      </div>
    </div>
  )
}
