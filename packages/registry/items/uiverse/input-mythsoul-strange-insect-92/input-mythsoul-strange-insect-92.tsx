export interface InputMythsoulStrangeInsect92Props {
  /** Clase CSS */
  className?: string
}

export function InputMythsoulStrangeInsect92({ className }: InputMythsoulStrangeInsect92Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-mythsoul-strange-insect-92 " + className : "puzel-uiverse-input-mythsoul-strange-insect-92"}
      style={{ display: "contents" }}
    >
      <div className="custom-search-container">
        <div className="custom-search-bar">
          <div className="custom-icon">
            <svg
              className="feather feather-search"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeWidth="2"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle r="8" cy="11" cx="11" />
              <line y2="16.65" x2="16.65" y1="21" x1="21" />
            </svg>
          </div>
          <input placeholder="Search..." className="custom-search-input" type="text" />
          <div className="custom-icon">
            <svg
              className="feather feather-filter"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeWidth="2"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <polygon points="22 3 2 3 10 13 10 19 14 21 14 13 22 3" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
