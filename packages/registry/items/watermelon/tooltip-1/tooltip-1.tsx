import { Button } from '@reg/watermelon/button/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@reg/watermelon/tooltip/tooltip';

const Tooltip1 = () => {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="lg">
          Default - with arrow
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Click to continue</p>
      </TooltipContent>
    </Tooltip>
  );
};

export default Tooltip1;

export { Tooltip1 }
