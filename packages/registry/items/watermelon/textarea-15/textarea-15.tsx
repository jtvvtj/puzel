import { useId } from 'react';

import { Label } from '@reg/watermelon/label/label';
import { Textarea } from '@reg/watermelon/textarea/textarea';

const Textarea15 = () => {
  const id = useId();

  return (
    <div className="w-full max-w-sm space-y-2">
      <Label htmlFor={id}>Fixed size Textarea</Label>
      <Textarea
        id={id}
        placeholder="Enter your response..."
        className="focus-visible:ring-primary/20 focus-visible:border-primary/50 [resize:none]"
      />
    </div>
  );
};

export default Textarea15;

export { Textarea15 }
