import React from "react";
import { Spinner } from "@reg/shadcn/spinner/spinner";

const SpinnerSize = () => {
  return (
    <div className="flex items-center gap-3">
      <Spinner className="size-4" />
      <Spinner className="size-6" />
      <Spinner className="size-8" />
    </div>
  );
};

export default SpinnerSize;

export { SpinnerSize }
