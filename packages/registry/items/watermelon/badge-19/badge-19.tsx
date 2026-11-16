import { BsBanFill } from 'react-icons/bs';

import { Badge } from '@reg/watermelon/badge/badge';

const Badge19 = () => {
  return (
    <Badge
      variant="outline"
      className="text-destructive bg-destructive/10 border-destructive rounded-sm"
    >
      <BsBanFill className="size-3" />
      Error
    </Badge>
  );
};

export default Badge19;

export { Badge19 }
