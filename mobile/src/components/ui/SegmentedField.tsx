import { FieldFrame } from "./FieldFrame";
import { SegmentedControl, type SegmentedControlProps } from "./SegmentedControl";

export interface SegmentedFieldProps<T extends string> extends SegmentedControlProps<T> {
  required?: boolean;
  helper?: string;
  error?: string | null;
}

/** Champ à deux ou trois choix courts (devise) : tous visibles, un seul appui. */
export function SegmentedField<T extends string>({ required, helper, error, ...control }: SegmentedFieldProps<T>) {
  return (
    <FieldFrame label={control.label} required={required} helper={helper} error={error}>
      <SegmentedControl {...control} />
    </FieldFrame>
  );
}
