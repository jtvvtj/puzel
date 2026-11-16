import { RadialCarousel } from '@reg/watermelon/radial-carousel/radial-carousel';

const ids = [
  '1506744038136-46273834b3fb',
  '1501785888041-af3ef285b470',
  '1469474968028-56623f02e42e',
  '1470071459604-3b5ec3a7fe05',
  '1441974231531-c6227db76b6e',
  '1500530855697-b586d89ba3ee',
];

export default function Demo() {
  return (
    <RadialCarousel
      radius={200}
      thumbnailSize={90}
      centerSize={300}
      items={ids.map((id, i) => ({
        id: i,
        url: `https://images.unsplash.com/photo-${id}?w=600&q=80`,
        title: `Paisaje ${i + 1}`,
      }))}
    />
  );
}
