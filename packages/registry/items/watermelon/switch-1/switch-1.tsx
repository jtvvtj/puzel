import { Label } from '@reg/watermelon/label/label';
import { Switch } from '@reg/watermelon/switch/switch';

const Switch1 = () => {
  return (
    <div className="flex items-center space-x-2">
      <Switch id="notifications" />
      <Label htmlFor="notifications">Enable Notifications</Label>
    </div>
  );
};

export default Switch1;

export { Switch1 }
