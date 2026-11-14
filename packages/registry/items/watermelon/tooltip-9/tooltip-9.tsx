import { Button } from '@reg/watermelon/button/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@reg/watermelon/tooltip/tooltip';

const Tooltip9 = () => {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="sm">
          Rounded
        </Button>
      </TooltipTrigger>
      <TooltipContent className="rounded-full">
        <p>This tooltip is rounded</p>
      </TooltipContent>
    </Tooltip>
  );
};

export default Tooltip9;

export { Tooltip9 }
