export interface Skeletons03Props {
  /** Clase CSS */
  className?: string
}

export function Skeletons03({ className }: Skeletons03Props) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="mx-auto w-full max-w-[700px] items-center gap-8 md:flex">
          <div className="flex h-[200px] w-full max-w-[300px] items-center justify-center rounded-xl bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] text-[#8899A8] dark:from-[#4B5563] dark:to-[#6B7280]">
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.84995 31.15C4.49995 31.15 4.09995 31.05 3.79995 30.85C3.09995 30.45 2.69995 29.8 2.69995 29V2.99999C2.69995 2.24999 3.09995 1.54999 3.79995 1.14999C4.49995 0.749994 5.29995 0.799994 5.99995 1.19999L28.4 14.25C29.05 14.65 29.4 15.3 29.4 16.05C29.4 16.75 29.05 17.45 28.4 17.8L5.94995 30.8C5.59995 31 5.19995 31.15 4.84995 31.15ZM4.89995 3.19999V28.8L26.9 16L4.89995 3.19999Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <div className="w-full space-y-3">
            <div className="h-3 w-full rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
            <div className="h-3 w-4/6 rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
            <div className="h-3 w-5/6 rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
            <div className="h-3 w-full rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
            <div className="h-3 w-5/6 rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
            <div className="h-3 w-4/6 rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
          </div>
        </div>
      </div>
    </section>
  )
}
