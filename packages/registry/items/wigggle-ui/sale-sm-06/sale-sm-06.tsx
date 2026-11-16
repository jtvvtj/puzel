import { Button } from "@reg/shadcn/button/button";
import { Field } from "@reg/shadcn/field/field";
import { Input } from "@reg/shadcn/input/input";
import { Label } from "@reg/shadcn/label/label";
import {
  Widget,
  WidgetContent,
  WidgetFooter,
  WidgetHeader,
  WidgetTitle,
} from "@reg/wigggle-ui/widget/widget";

const WidgetDemo = () => (
  <Widget design="mumbai">
    <WidgetHeader className="flex items-center justify-center">
      <WidgetTitle>Wait before you go!</WidgetTitle>
    </WidgetHeader>
    <WidgetContent className="flex-col gap-2">
      <Label size="sm" weight="semibold">
        15% OFF on next order
      </Label>
      <Field>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="Your Email"
          required
        />
      </Field>
    </WidgetContent>
    <WidgetFooter>
      <Button variant="productive" className="w-full" size="sm">
        Claim 15%
      </Button>
    </WidgetFooter>
  </Widget>
);

export default WidgetDemo;

export { WidgetDemo }
