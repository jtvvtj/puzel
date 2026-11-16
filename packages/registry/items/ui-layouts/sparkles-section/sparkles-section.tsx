import React from 'react';
import Image from './next-image';
import { Sparkles } from './sparkles';

function index() {
  return (
    <>
      <main className=' h-screen  w-full  overflow-hidden bg-black text-white '>
        <section className='container mx-auto relative h-[90vh] mt-4 border border-white/10 w-full overflow-hidden rounded-2xl'>
          <Image
            src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAwIiBoZWlnaHQ9IjEwMDAiIHZpZXdCb3g9IjAgMCAxMDAwIDEwMDAiPjxkZWZzPjxyYWRpYWxHcmFkaWVudCBpZD0iZyIgY3g9IjUwJSIgY3k9IjEwMCUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNjM2NmYxIiBzdG9wLW9wYWNpdHk9Ii41NSIvPjxzdG9wIG9mZnNldD0iLjUiIHN0b3AtY29sb3I9IiMxZTFiNGIiIHN0b3Atb3BhY2l0eT0iLjUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwMDAiLz48L3JhZGlhbEdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwMCIgaGVpZ2h0PSIxMDAwIiBmaWxsPSJ1cmwoI2cpIi8+PC9zdmc+'
            width={1000}
            height={1000}
            className='w-full h-full absolute top-0 left-0'
            alt='bg-image'
          />
          <article className='grid gap-4 text-center relative z-10 pt-10'>
            <span className='inline-block xl:text-base text-sm border p-1 px-3 w-fit mx-auto rounded-full border-[#3273ff] bg-[#0f1c35]'>
              Early Access
            </span>
            <h1 className='2xl:text-6xl  xl:text-5xl text-5xl font-semibold bg-linear-to-b from-[#edeffd] to-[#7b9cda] bg-clip-text text-transparent leading-[100%] tracking-tighter'>
              Become an Animation Expert <br /> Easily at Our Academy
            </h1>
            <span>
              Our expert-led courses are perfect for all skill levels. Gain{' '}
              <br />
              hands-on experience and create stunning animations <br />{' '}
              effortlessly. Join us today!
            </span>
            <button className='border border-blue-400 w-fit p-2 px-4 rounded-md bg-blue-900/40 hover:bg-blue-900/60  backdrop-blur-2xl mx-auto text-white'>
              Take The Course
            </button>
          </article>

          <div className='absolute bottom-0 z-2 h-[400px] w-screen overflow-hidden mask-[radial-gradient(100%_50%,white,transparent)] before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_bottom_center,#3273ff,transparent_90%)] before:opacity-40 after:absolute'>
            <Sparkles
              density={1800}
              speed={1.2}
              color='#48b6ff'
              direction='top'
              className='absolute inset-x-0 bottom-0 h-full w-full '
            />
          </div>
        </section>
      </main>
    </>
  );
}

export default index;