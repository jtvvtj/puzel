'use client';

import { ArrowRight } from 'lucide-react';

const ButtonHover14 = ({ label = 'Agendar llamada' }: { label?: string }) => {
  return (
    <>
      <button className='group cursor-pointer slide-anime px-5 py-3 rounded-full w-[180px] shadow bg-primary-base text-primary flex justify-between items-center font-semibold '>
        {label}
        <div className='group-hover:translate-x-2 transition-all'>
          <ArrowRight />
        </div>
      </button>
    </>
  );
};

export default ButtonHover14;

export { ButtonHover14 }
