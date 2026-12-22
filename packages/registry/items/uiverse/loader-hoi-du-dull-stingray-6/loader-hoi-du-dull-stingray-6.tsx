export interface LoaderHoiDuDullStingray6Props {
  /** Clase CSS */
  className?: string
}

export function LoaderHoiDuDullStingray6({ className }: LoaderHoiDuDullStingray6Props) {
  return (
    <div className={className ? "puzel-uiverse-loader-hoi-du-dull-stingray-6 " + className : "puzel-uiverse-loader-hoi-du-dull-stingray-6"}>
      <div className="loader" />
      <span className="loading" />
    </div>
  )
}
