export interface CardAdmin12121FluffyVampirebat68Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAdmin12121FluffyVampirebat68({ text = "How it works", className }: CardAdmin12121FluffyVampirebat68Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-admin12121-fluffy-vampirebat-68 " + className : "puzel-uiverse-card-admin12121-fluffy-vampirebat-68"}
      style={{ display: "contents" }}
    >
      <div className="wrapper">
        <article>
          <span className="h1">How to create a pop-up without JavaScript</span>
          <p>
            Ever wanted a pop-up mechanism on your website, but you don't want to use JavaScript? Here's how:
          </p>
          <p>Toggle the <strong>How it works</strong> button for more info.</p>
        </article>
        <details>
          <summary>
            {text}
            <svg
              viewBox="0 0 256 256"
              fill="currentColor"
              height="192"
              width="192"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect fill="none" height="256" width="256" />
              <circle
                strokeWidth="16"
                strokeLinejoin="round"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                r="96"
                cy="128"
                cx="128"
              />
              <circle r="12" cy="180" cx="128" />
              <path
                strokeWidth="16"
                strokeLinejoin="round"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M127.9995,144.0045v-8a28,28,0,1,0-28-28"
              />
            </svg>
          </summary>
          <div>
            <p>
              The scaling effect you see when you open this{" "}
              <code>&lt;details&gt;</code>
              {" "}element is created by using a keyframe animation.
            </p>
            <p />
            <pre>
              <code>
                {"@keyframes scale { \n 0% {\n  transform: scale(0);\n }\n 100% {\n  transform: scale(1);\n }\n}"}
              </code>
            </pre>
            <p />
            <p>
              This animation is added to the{" "}
              <code>&lt;div&gt;</code>
              , but only when the{" "}
              <code>[open]</code>
              {" "}attribute is toggled.
            </p>
            <p />
            <pre><code>{"details[open] div { \n animation: scale .15s ease;\n}"}</code></pre>
            <p />
            <p>
              Sadly there's no way (that I know of) to animate the{" "}
              <code>&lt;div&gt;</code>
              {" "}when the{" "}
              <code>&lt;details&gt;</code>
              {" "}is closing.
            </p>
          </div>
        </details>
      </div>
    </div>
  )
}
