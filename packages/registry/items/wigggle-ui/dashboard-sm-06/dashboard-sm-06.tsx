import { Button } from "@reg/shadcn/button/button";
import { Textarea } from "@reg/shadcn/textarea/textarea";
import {
  Widget,
  WidgetContent,
  WidgetFooter,
} from "@reg/wigggle-ui/widget/widget";

const WidgetDemo = () => (
  <Widget className="gap-3" design="mumbai">
    <WidgetContent className="w-full flex-col items-start justify-start gap-2">
      <Textarea
        className="h-full max-h-28"
        placeholder="Type your message here."
      />
    </WidgetContent>
    <WidgetFooter>
      <Button className="w-full" size="sm">
        Send Feedback
      </Button>
    </WidgetFooter>
  </Widget>
);

export default WidgetDemo;

export { WidgetDemo }
