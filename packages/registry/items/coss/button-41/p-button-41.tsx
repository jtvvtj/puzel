"use client";

import { useState } from "react";
import { Button } from "@reg/coss/button/button";

export function Button41() {
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = () => {
    setIsLoading(true);

    window.setTimeout(() => {
      setIsLoading(false);
    }, 1000);
  };

  return (
    <Button loading={isLoading} onClick={handleClick}>
      Submit
    </Button>
  );
}
