export interface RatingSizesProps {
  /** Clase CSS */
  className?: string
}

export function RatingSizes({ className }: RatingSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* xs */}
      <div className="rating rating-xs">
        <input
          type="radio"
          name="rating-5"
          className="mask mask-star-2 bg-orange-400"
          aria-label="1 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-5"
          className="mask mask-star-2 bg-orange-400"
          aria-label="2 star"
          defaultChecked
        />
        {" "}
        <input
          type="radio"
          name="rating-5"
          className="mask mask-star-2 bg-orange-400"
          aria-label="3 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-5"
          className="mask mask-star-2 bg-orange-400"
          aria-label="4 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-5"
          className="mask mask-star-2 bg-orange-400"
          aria-label="5 star"
        />
      </div>
      {/* sm */}
      <div className="rating rating-sm">
        <input
          type="radio"
          name="rating-6"
          className="mask mask-star-2 bg-orange-400"
          aria-label="1 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-6"
          className="mask mask-star-2 bg-orange-400"
          aria-label="2 star"
          defaultChecked
        />
        {" "}
        <input
          type="radio"
          name="rating-6"
          className="mask mask-star-2 bg-orange-400"
          aria-label="3 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-6"
          className="mask mask-star-2 bg-orange-400"
          aria-label="4 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-6"
          className="mask mask-star-2 bg-orange-400"
          aria-label="5 star"
        />
      </div>
      {/* md */}
      <div className="rating rating-md">
        <input
          type="radio"
          name="rating-7"
          className="mask mask-star-2 bg-orange-400"
          aria-label="1 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-7"
          className="mask mask-star-2 bg-orange-400"
          aria-label="2 star"
          defaultChecked
        />
        {" "}
        <input
          type="radio"
          name="rating-7"
          className="mask mask-star-2 bg-orange-400"
          aria-label="3 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-7"
          className="mask mask-star-2 bg-orange-400"
          aria-label="4 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-7"
          className="mask mask-star-2 bg-orange-400"
          aria-label="5 star"
        />
      </div>
      {/* lg */}
      <div className="rating rating-lg">
        <input
          type="radio"
          name="rating-8"
          className="mask mask-star-2 bg-orange-400"
          aria-label="1 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-8"
          className="mask mask-star-2 bg-orange-400"
          aria-label="2 star"
          defaultChecked
        />
        {" "}
        <input
          type="radio"
          name="rating-8"
          className="mask mask-star-2 bg-orange-400"
          aria-label="3 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-8"
          className="mask mask-star-2 bg-orange-400"
          aria-label="4 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-8"
          className="mask mask-star-2 bg-orange-400"
          aria-label="5 star"
        />
      </div>
      {/* xl */}
      <div className="rating rating-xl">
        <input
          type="radio"
          name="rating-9"
          className="mask mask-star-2 bg-orange-400"
          aria-label="1 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-9"
          className="mask mask-star-2 bg-orange-400"
          aria-label="2 star"
          defaultChecked
        />
        {" "}
        <input
          type="radio"
          name="rating-9"
          className="mask mask-star-2 bg-orange-400"
          aria-label="3 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-9"
          className="mask mask-star-2 bg-orange-400"
          aria-label="4 star"
        />
        {" "}
        <input
          type="radio"
          name="rating-9"
          className="mask mask-star-2 bg-orange-400"
          aria-label="5 star"
        />
      </div>
    </div>
  )
}
