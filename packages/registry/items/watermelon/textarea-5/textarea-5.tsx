import { useId } from 'react';

import { Label } from '@reg/watermelon/label/label';
import { Textarea } from '@reg/watermelon/textarea/textarea';

const Textarea5 = () => {
  const id = useId();

  return (
    <div className="w-full max-w-sm space-y-2">
      <Label htmlFor={id}>Styled textarea</Label>
      <Textarea
        id={id}
        placeholder="Start typing..."
        className="focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20 dark:focus-visible:ring-emerald-500/40"
      />
    </div>
  );
};

export default Textarea5;

export { Textarea5 }
