export interface RatingReadOnlyRatingProps {
  /** Clase CSS */
  className?: string
}

export function RatingReadOnlyRating({ className }: RatingReadOnlyRatingProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="rating">
        <div className="mask mask-star" aria-label="1 star" />
        <div className="mask mask-star" aria-label="2 star" />
        <div className="mask mask-star" aria-label="3 star" aria-current="true" />
        <div className="mask mask-star" aria-label="4 star" />
        <div className="mask mask-star" aria-label="5 star" />
      </div>
    </div>
  )
}
