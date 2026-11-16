'use client';
import { SpotLightItem, Spotlight } from './spotlight';
import Image from './next-image';
import React from 'react';

export default function SpotlightCard4() {
  return (
    <div className='relative bg-black sm:p-8 px-4 rounded-md'>
      <Spotlight className='sm:w-120 w-full mx-auto' ProximitySpotlight={true}>
        <SpotLightItem>
          <div className="relative text-center z-10 sm:px-8 px-4 py-6 rounded-lg w-fit  bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHBhdGggZD0iTTQwIDBIMFY0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmZmZmIiBzdHJva2Utb3BhY2l0eT0iLjA4Ii8+PC9zdmc+')] bg-cover   bg-black h-full mx-auto">
            <>
              <Image
                src={'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MDAiIGhlaWdodD0iMzAwIiB2aWV3Qm94PSIwIDAgNjAwIDMwMCI+PGRlZnM+PHJhZGlhbEdyYWRpZW50IGlkPSJnIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmYWNjMTUiIHN0b3Atb3BhY2l0eT0iLjQ1Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZmFjYzE1IiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjwvZGVmcz48Y2lyY2xlIGN4PSIzMDAiIGN5PSIxNTAiIHI9IjE0MCIgZmlsbD0idXJsKCNnKSIvPjxwYXRoIGQ9Ik0zMDAgNjBsMjQgNTYgNjEgNS00NiA0MCAxNCA2MC01My0zMi01MyAzMiAxNC02MC00Ni00MCA2MS01eiIgZmlsbD0iI2ZkZTA0NyIvPjwvc3ZnPg=='}
                alt='grid'
                width={600}
                className='w-fit mx-auto '
                height={600}
              />
              <h1 className='text-2xl pt-5 font-semibold tracking-tight text-white'>
                Seamless Animation For All
              </h1>
              <p className='pt-2 lg:text-base text-sm  text-neutral-300 capitalize'>
                Effortlessly connect with today's leading technologies including React, TypeScript,
                Next.js, Tailwind CSS, Motion, and Cypress.
              </p>
            </>
          </div>
        </SpotLightItem>
      </Spotlight>
    </div>
  );
}

export { SpotlightCard4 }
