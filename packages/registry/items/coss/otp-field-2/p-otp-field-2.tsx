import { Field, FieldLabel } from "@reg/coss/field/field";
import { OTPField, OTPFieldInput } from "@reg/coss/otp-field/otp-field";

const OTP_LENGTH = 4;

const OTP_SLOT_KEYS = Array.from(
  { length: OTP_LENGTH },
  (_, i) => `otp-slot-${i}`,
);

export function OtpField2() {
  return (
    <Field>
      <FieldLabel className="sr-only">One-time password</FieldLabel>
      <OTPField length={OTP_LENGTH} size="lg">
        {OTP_SLOT_KEYS.map((slotKey, index) => (
          <OTPFieldInput
            key={slotKey}
            aria-label={
              index === 0
                ? undefined
                : `Character ${index + 1} of ${OTP_LENGTH}`
            }
          />
        ))}
      </OTPField>
    </Field>
  );
}
