import { useId } from 'react';

import { Label } from '@reg/watermelon/label/label';
import { Textarea } from '@reg/watermelon/textarea/textarea';

const TextArea21 = () => {
  const id = useId();

  return (
    <div className="w-full max-w-xs space-y-2">
      <Label htmlFor={id}>Project Notes</Label>
      <Textarea
        id={id}
        className="bg-muted focus-visible:ring-primary/20 focus-visible:border-primary/50 rounded-sm border-transparent shadow-sm focus-visible:ring-2"
        placeholder="Write a quick note about your project..."
      />
    </div>
  );
};

export default TextArea21;

export { TextArea21 }
