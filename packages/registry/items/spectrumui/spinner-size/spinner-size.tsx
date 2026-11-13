import React from "react";
import { Spinner } from "@reg/shadcn/spinner/spinner";

const SpinnerSize = () => {
  return (
    <div className="flex items-center gap-3">
      <Spinner size="small" />
      <Spinner size="medium" />
      <Spinner size="large" />
    </div>
  );
};

export default SpinnerSize;

export { SpinnerSize }
