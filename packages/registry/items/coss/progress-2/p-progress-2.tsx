import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@reg/coss/progress/progress";

export function Progress2({
  label = "Exportando datos",
  value = 60,
}: {
  label?: string;
  value?: number;
}) {
  return (
    <Progress value={value}>
      <div className="flex items-center justify-between gap-2">
        <ProgressLabel>{label}</ProgressLabel>
        <ProgressValue />
      </div>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </Progress>
  );
}
