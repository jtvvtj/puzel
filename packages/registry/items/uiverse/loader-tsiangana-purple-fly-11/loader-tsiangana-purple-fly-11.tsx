export interface LoaderTsianganaPurpleFly11Props {
  /** Clase CSS */
  className?: string
}

export function LoaderTsianganaPurpleFly11({ className }: LoaderTsianganaPurpleFly11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-tsiangana-purple-fly-11 " + className : "puzel-uiverse-loader-tsiangana-purple-fly-11"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <svg
          viewBox="0 0 16 16"
          className="light bi bi-lightning-charge-fill"
          fill="currentColor"
          height="28"
          width="28"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M11.251.068a.5.5 0 0 1 .227.58L9.677 6.5H13a.5.5 0 0 1 .364.843l-8 8.5a.5.5 0 0 1-.842-.49L6.323 9.5H3a.5.5 0 0 1-.364-.843l8-8.5a.5.5 0 0 1 .615-.09z" />
        </svg>
      </div>
    </div>
  )
}
