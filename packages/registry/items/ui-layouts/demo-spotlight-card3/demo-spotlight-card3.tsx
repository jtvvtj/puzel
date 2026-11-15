// @ts-nocheck
'use client';

// https://buildui.com/recipes/spotlight

import { cn } from '@reg/lib/utils';
import Image from './next-image';
import React, { type MouseEvent, useRef, useState } from 'react';

export default function DemoSpotlightCard3() {
  const boxWrapper = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const [mousePosition, setMousePosition] = React.useState({
    x: null,
    y: null,
  });
  React.useEffect(() => {
    const updateMousePosition = (ev: { clientX: any; clientY: any }) => {
      setMousePosition({ x: ev.clientX, y: ev.clientY });
    };
    window.addEventListener('mousemove', updateMousePosition);
    return () => {
      window.removeEventListener('mousemove', updateMousePosition);
    };
  }, []);

  const [overlayColor, setOverlayColor] = useState({ x: 0, y: 0 });
  const handleMouemove = ({ currentTarget, clientX, clientY }): MouseEvent => {
    const { left, top } = currentTarget.getBoundingClientRect();

    const x = clientX - left;
    const y = clientY - top;

    setOverlayColor({ x, y });
  };
  // console.log(overlayColor)

  return (
    <div className='relative bg-black sm:p-8 p-2 rounded-md'>
      <div
        onMouseMove={handleMouemove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        ref={boxWrapper}
        className={cn(
          'group relative rounded-lg  p-[2px] bg-[#eeeeee15] overflow-hidden w-fit mx-auto'
        )}
      >
        {isHovered && (
          <div
            className='pointer-events-none absolute opacity-0 z-50 rounded-xl w-full h-full group-hover:opacity-100  transition duration-300 '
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
        )}

        <div
          className='absolute opacity-0 group-hover:opacity-100 z-10 inset-0 bg-fixed rounded-lg'
          style={{
            background: `radial-gradient(circle at ${mousePosition.x}px ${mousePosition.y}px, #ffffff76 0%,transparent 20%,transparent) fixed `,
          }}
        ></div>

        <div className="relative text-center z-10 sm:px-8 px-4 py-6 rounded-lg w-fit  bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHBhdGggZD0iTTQwIDBIMFY0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utb3BhY2l0eT0iLjA4Ii8+PC9zdmc+')] bg-cover   bg-black h-full mx-auto">
          <>
            <Image
              src={'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MDAiIGhlaWdodD0iMzAwIiB2aWV3Qm94PSIwIDAgNjAwIDMwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjM2YzZjQ2Ij48cGF0aCBkPSJNNDAgMjYwSDU2ME00MCAyMDBINTYwTTQwIDE0MEg1NjBNNDAgODBINTYwIi8+PC9nPjxnIGZpbGw9IiM2MzY2ZjEiPjxyZWN0IHg9IjcwIiB5PSIxNzAiIHdpZHRoPSI0NCIgaGVpZ2h0PSI5MCIgcng9IjYiLz48cmVjdCB4PSIxNTAiIHk9IjEyMCIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjE0MCIgcng9IjYiLz48cmVjdCB4PSIyMzAiIHk9IjE1MCIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjExMCIgcng9IjYiLz48cmVjdCB4PSIzMTAiIHk9IjgwIiB3aWR0aD0iNDQiIGhlaWdodD0iMTgwIiByeD0iNiIvPjxyZWN0IHg9IjM5MCIgeT0iMTEwIiB3aWR0aD0iNDQiIGhlaWdodD0iMTUwIiByeD0iNiIvPjxyZWN0IHg9IjQ3MCIgeT0iNTAiIHdpZHRoPSI0NCIgaGVpZ2h0PSIyMTAiIHJ4PSI2IiBmaWxsPSIjYTViNGZjIi8+PC9nPjwvc3ZnPg=='}
              alt='grid'
              width={600}
              className='w-fit mx-auto '
              height={600}
            />
            <h1 className='text-3xl pt-6 font-medium tracking-tight text-white'>
              Subscriber Growth
            </h1>
            <p className='pt-2  text-neutral-300 capitalize'>
              Experience a significant boost in your subscriber <br /> count, achieving 3x growth.
            </p>
          </>
        </div>
      </div>
    </div>
  );
}

export { DemoSpotlightCard3 }
