import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@reg/coss/meter/meter";

export function Meter1({
  label = "Almacenamiento usado",
  value = 75,
}: {
  label?: string;
  value?: number;
}) {
  return (
    <Meter value={value}>
      <div className="flex items-center justify-between gap-2">
        <MeterLabel>{label}</MeterLabel>
        <MeterValue />
      </div>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  );
}
