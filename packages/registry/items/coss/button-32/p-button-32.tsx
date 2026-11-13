import { Badge } from "@reg/coss/badge/badge";
import { Button } from "@reg/coss/button/button";

export function Button32() {
  return (
    <Button variant="outline">
      Messages
      <Badge className="-me-1" variant="outline">
        18
      </Badge>
    </Button>
  );
}
