import { TextShimmer } from './text-shimmer';

export function TextShimmerBasic() {
  return (
    <TextShimmer className='font-mono text-sm' duration={1}>
      Generando código...
    </TextShimmer>
  );
}

export default TextShimmerBasic
