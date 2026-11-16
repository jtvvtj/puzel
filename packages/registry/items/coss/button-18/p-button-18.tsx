import { Button } from "@reg/coss/button/button";
import { Spinner } from "@reg/coss/spinner/spinner";

export function Button18() {
  return (
    <Button disabled>
      <Spinner />
      Loading...
    </Button>
  );
}
