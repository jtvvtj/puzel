"use client";

import { Cursor, CursorBody, CursorName, CursorPointer } from "@reg/kibo-ui/cursor/cursor";

const Example = () => (
  <Cursor>
    <CursorPointer />
    <CursorBody>
      <CursorName>Hayden</CursorName>
    </CursorBody>
  </Cursor>
);

export default Example;

export { Example }
