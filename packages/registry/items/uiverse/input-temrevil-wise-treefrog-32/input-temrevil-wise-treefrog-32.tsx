export interface InputTemrevilWiseTreefrog32Props {
  /** Clase CSS */
  className?: string
}

export function InputTemrevilWiseTreefrog32({ className }: InputTemrevilWiseTreefrog32Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-temrevil-wise-treefrog-32 " + className : "puzel-uiverse-input-temrevil-wise-treefrog-32"}
      style={{ display: "contents" }}
    >
      <div className="input-wrapper">
        <input placeholder="Search..." type="text" className="input" />
        {" "}
        <svg
          strokeWidth="2"
          stroke="currentColor"
          fill="none"
          viewBox="0 0 24 24"
          height="24"
          width="24"
          className="search-icon"
        >
          <circle r="8" cy="11" cx="11" />
          <line y2="16.65" x2="16.65" y1="21" x1="21" />
        </svg>
        {" "}
        <svg
          strokeWidth="2"
          stroke="currentColor"
          fill="none"
          viewBox="0 0 1792 1792"
          height="24"
          width="24"
          className="filter-icon"
        >
          <path d="M1595 295q17 41-14 70l-493 493v742q0 42-39 59-13 5-25 5-27 0-45-19l-256-256q-19-19-19-45v-486l-493-493q-31-29-14-70 17-39 59-39h1280q42 0 59 39z" />
        </svg>
      </div>
    </div>
  )
}
