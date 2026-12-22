export interface LoaderCodeciteMeanPuma17Props {
  /** Clase CSS */
  className?: string
}

export function LoaderCodeciteMeanPuma17({ className }: LoaderCodeciteMeanPuma17Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-codecite-mean-puma-17 " + className : "puzel-uiverse-loader-codecite-mean-puma-17"}
      style={{ display: "contents" }}
    >
      <div className="spinner-container">
        <div className="spinner">
          <div className="spinner">
            <div className="spinner">
              <div className="spinner"><div className="spinner"><div className="spinner" /></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
