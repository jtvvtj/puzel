export interface HorizontalListProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HorizontalList({ text = "Affiliate Program", className }: HorizontalListProps) {
  return (
    <ul className={className ? "flex flex-wrap items-center justify-center text-gray-900 dark:text-white " + className : "flex flex-wrap items-center justify-center text-gray-900 dark:text-white"}>
      <li><a href="#" className="me-4 hover:underline md:me-6 ">About</a></li>
      <li><a href="#" className="me-4 hover:underline md:me-6">Premium</a></li>
      <li><a href="#" className="me-4 hover:underline md:me-6 ">Campaigns</a></li>
      <li><a href="#" className="me-4 hover:underline md:me-6">Blog</a></li>
      <li><a href="#" className="me-4 hover:underline md:me-6">{text}</a></li>
      <li><a href="#" className="me-4 hover:underline md:me-6">FAQs</a></li>
      <li><a href="#" className="me-4 hover:underline md:me-6">Contact</a></li>
    </ul>
  )
}
