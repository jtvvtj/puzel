export interface RatingMaskStar2WithGreen500ColorProps {
  /** Clase CSS */
  className?: string
}

export function RatingMaskStar2WithGreen500Color({ className }: RatingMaskStar2WithGreen500ColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="rating">
        <input
          type="radio"
          name="rating-4"
          className="mask mask-star-2 bg-green-500"
          aria-label="1 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-4"
          className="mask mask-star-2 bg-green-500"
          aria-label="2 star"
          defaultChecked
        />
        {" "}
        <input
          type="radio"
          name="rating-4"
          className="mask mask-star-2 bg-green-500"
          aria-label="3 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-4"
          className="mask mask-star-2 bg-green-500"
          aria-label="4 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-4"
          className="mask mask-star-2 bg-green-500"
          aria-label="5 star"
        />
      </div>
    </div>
  )
}
