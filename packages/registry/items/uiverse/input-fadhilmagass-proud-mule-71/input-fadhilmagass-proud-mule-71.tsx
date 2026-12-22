export interface InputFadhilmagassProudMule71Props {
  /** Clase CSS */
  className?: string
}

export function InputFadhilmagassProudMule71({ className }: InputFadhilmagassProudMule71Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-fadhilmagass-proud-mule-71 " + className : "puzel-uiverse-input-fadhilmagass-proud-mule-71"}
      style={{ display: "contents" }}
    >
      <div id="container" className="custom-container">
        <div id="searchBar" className="custom-search-bar dark-mode">
          <svg
            height="24"
            width="24"
            stroke="currentColor"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="custom-search-icon dark-mode"
          >
            <path
              d="M11 19a8 8 0 100-16 8 8 0 000 16zm8-8l5 5"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
          {" "}
          <input placeholder="Search..." className="custom-search-input dark-mode" type="text" />
          {" "}
          <svg
            height="24"
            width="24"
            stroke="currentColor"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="custom-filter-icon dark-mode"
          >
            <path
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707l-6.414 6.414A2 2 0 0013 14.828V17.586a1 1 0 01-.293.707l-2 2A1 1 0 019 19.586V14.828a2 2 0 00-.293-1.414L2.293 6.707A1 1 0 012 6V4z"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}
