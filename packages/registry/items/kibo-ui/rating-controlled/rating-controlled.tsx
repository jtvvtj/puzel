"use client";

import { Rating, RatingButton } from "@reg/kibo-ui/rating/rating";
import { Input } from "@reg/shadcn/input/input";
import { useState } from "react";

const Example = () => {
  const [value, setValue] = useState(3);

  return (
    <>
      <Rating onValueChange={setValue} value={value}>
        {Array.from({ length: 5 }).map((_, index) => (
          <RatingButton key={index} />
        ))}
      </Rating>
      <Input
        className="w-32 bg-background"
        max={5}
        min={0}
        onChange={(e) => setValue(Number(e.target.value))}
        type="number"
        value={value}
      />
    </>
  );
};

export default Example;

export { Example }
