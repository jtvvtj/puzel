export interface RatingMaskStar2WithWarningColorProps {
  /** Clase CSS */
  className?: string
}

export function RatingMaskStar2WithWarningColor({ className }: RatingMaskStar2WithWarningColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="rating">
        <input
          type="radio"
          name="rating-2"
          className="mask mask-star-2 bg-orange-400"
          aria-label="1 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-2"
          className="mask mask-star-2 bg-orange-400"
          aria-label="2 star"
          defaultChecked
        />
        {" "}
        <input
          type="radio"
          name="rating-2"
          className="mask mask-star-2 bg-orange-400"
          aria-label="3 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-2"
          className="mask mask-star-2 bg-orange-400"
          aria-label="4 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-2"
          className="mask mask-star-2 bg-orange-400"
          aria-label="5 star"
        />
      </div>
    </div>
  )
}
