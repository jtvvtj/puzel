'use client';
import { SpotLightItem, Spotlight } from './spotlight';
import Image from './next-image';
import React from 'react';

export default function SpotlightCard3() {
  return (
    <div className='relative bg-black sm:p-8 px-4 rounded-md'>
      <Spotlight
        className='sm:w-96 w-full mx-auto'
        ProximitySpotlight={false}
        HoverFocusSpotlight={true}
      >
        <SpotLightItem>
          <div className="relative text-center z-10 sm:px-8 px-4 py-6 rounded-lg w-full  bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHBhdGggZD0iTTQwIDBIMFY0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utb3BhY2l0eT0iLjA4Ii8+PC9zdmc+')] bg-cover   bg-black h-full mx-auto">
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
          </div>
        </SpotLightItem>
      </Spotlight>
    </div>
  );
}

export { SpotlightCard3 }
