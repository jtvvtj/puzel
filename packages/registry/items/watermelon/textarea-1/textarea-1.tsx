import { Textarea } from '@reg/watermelon/textarea/textarea';

const Textarea1 = () => {
  return (
    <Textarea
      placeholder="Write something..."
      className="focus-visible:ring-primary/20 focus-visible:border-primary/50 w-full max-w-sm rounded-sm shadow-sm focus-visible:ring-2"
    />
  );
};

export default Textarea1;

export { Textarea1 }
