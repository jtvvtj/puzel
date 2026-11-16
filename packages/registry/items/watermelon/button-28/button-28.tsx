import { FiPlus } from 'react-icons/fi';

import { Button } from '@reg/watermelon/button/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@reg/watermelon/tooltip/tooltip';

const Button28 = () => {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="secondary" size="icon" className="rounded-full">
          <FiPlus className="size-5" />
          <span className="sr-only">Add new item</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent className="px-2 py-1 text-xs">
        Add new item
      </TooltipContent>
    </Tooltip>
  );
};

export default Button28;

export { Button28 }
