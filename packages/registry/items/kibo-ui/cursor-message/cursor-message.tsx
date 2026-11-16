"use client";

import { Cursor, CursorBody, CursorMessage, CursorPointer } from "@reg/kibo-ui/cursor/cursor";

const Example = () => (
  <Cursor color="#000000">
    <CursorPointer />
    <CursorBody>
      <CursorMessage>That looks great!</CursorMessage>
    </CursorBody>
  </Cursor>
);

export default Example;

export { Example }
