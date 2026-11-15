// @ts-nocheck
'use client';

// // https://buildui.com/recipes/spotlight

import { cn } from '@reg/lib/utils';
import Image from './next-image';
import React, { type MouseEvent, useRef, useState } from 'react';

export default function DemoSpotlightCard2() {
  const boxWrapper = useRef(null);
  const [overlayColor, setOverlayColor] = useState({ x: 0, y: 0 });
  const handleMouemove = ({ currentTarget, clientX, clientY }): MouseEvent => {
    const { left, top } = currentTarget.getBoundingClientRect();

    const x = clientX - left;
    const y = clientY - top;

    setOverlayColor({ x, y });
  };

  return (
    <>
      <div
        onMouseMove={handleMouemove}
        ref={boxWrapper}
        className={`group relative rounded-lg border-2 bg-black   overflow-hidden w-fit mx-auto`}
      >
        <div
          className='pointer-events-none absolute opacity-0 z-50 rounded-lg w-full h-full group-hover:opacity-100  transition duration-300 '
          style={{
            background: `
            radial-gradient(
              250px circle at ${overlayColor.x}px ${overlayColor.y}px,
              rgba(255, 255, 255, 0.137),
              transparent 80%
            )
          `,
          }}
        />

        <div className="relative text-center z-10 px-0 py-16 rounded-lg w-fit   bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHBhdGggZD0iTTQwIDBIMFY0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utb3BhY2l0eT0iLjA4Ii8+PC9zdmc+')] bg-cover  bg-black h-full mx-auto">
          <>
            <Image
              src={'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MDAiIGhlaWdodD0iMzYwIiB2aWV3Qm94PSIwIDAgNjAwIDM2MCI+PHJlY3QgeD0iNDAiIHk9IjMwIiB3aWR0aD0iMzMwIiBoZWlnaHQ9IjcwIiByeD0iMTgiIGZpbGw9IiMyNzI3MmEiLz48cmVjdCB4PSI2NCIgeT0iNTIiIHdpZHRoPSIyMjAiIGhlaWdodD0iMTAiIHJ4PSI1IiBmaWxsPSIjYTFhMWFhIi8+PHJlY3QgeD0iNjQiIHk9IjcyIiB3aWR0aD0iMTUwIiBoZWlnaHQ9IjEwIiByeD0iNSIgZmlsbD0iIzcxNzE3YSIvPjxyZWN0IHg9IjIzMCIgeT0iMTMwIiB3aWR0aD0iMzMwIiBoZWlnaHQ9IjcwIiByeD0iMTgiIGZpbGw9IiM0ZjQ2ZTUiLz48cmVjdCB4PSIyNTQiIHk9IjE1MiIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIxMCIgcng9IjUiIGZpbGw9IiNlMGU3ZmYiLz48cmVjdCB4PSIyNTQiIHk9IjE3MiIgd2lkdGg9IjE3MCIgaGVpZ2h0PSIxMCIgcng9IjUiIGZpbGw9IiNjN2QyZmUiLz48cmVjdCB4PSI0MCIgeT0iMjMwIiB3aWR0aD0iMjgwIiBoZWlnaHQ9IjcwIiByeD0iMTgiIGZpbGw9IiMyNzI3MmEiLz48cmVjdCB4PSI2NCIgeT0iMjUyIiB3aWR0aD0iMTkwIiBoZWlnaHQ9IjEwIiByeD0iNSIgZmlsbD0iI2ExYTFhYSIvPjxyZWN0IHg9IjY0IiB5PSIyNzIiIHdpZHRoPSIxMjAiIGhlaWdodD0iMTAiIHJ4PSI1IiBmaWxsPSIjNzE3MTdhIi8+PC9zdmc+'}
              alt='grid'
              width={600}
              className='mx-auto w-[85%]'
              height={600}
            />
            <h1 className='text-xl font-semibold tracking-tight text-white'>
              Create Group Effortlessly
            </h1>
            <p className='pt-2  lg:text-base text-sm  text-neutral-300 capitalize'>
              Seamless chats, crystal-clear videos, and <br />
              premium audio quality
            </p>
          </>
        </div>
      </div>
    </>
  );
}

export { DemoSpotlightCard2 }
