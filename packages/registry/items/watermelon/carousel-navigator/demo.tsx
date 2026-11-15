import { useState } from 'react';
import { CarouselNavigator } from '@reg/watermelon/carousel-navigator/carousel-navigator';

export default function Demo() {
  const [index, setIndex] = useState(0);
  return (
    <CarouselNavigator
      totalSlides={4}
      autoDelay={5000}
      currentIndex={index}
      onIndexChange={setIndex}
    />
  );
}
