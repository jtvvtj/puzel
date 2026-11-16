import { Link } from "react-router-dom";
import { Badge } from "@reg/watermelon/badge/badge";

export default function Badge03() {
  return (
    <Badge asChild variant="outline">
      <Link to="https://aliimam.in" target="_blank">
        aliimam.in
      </Link>
    </Badge>
  );
}

export { Badge03 }
