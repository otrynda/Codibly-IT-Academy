import { DURATION_OPTIONS } from "../../lib/constants";
import { useLang } from "../../i18n";

type Props = {
  start: string;
  duration: number;
  submitting: boolean;
  onStartChange: (value: string) => void;
  onDurationChange: (value: number) => void;
  onSubmit: () => void;
};

export default function BookingForm({ start, duration, submitting, onStartChange, onDurationChange, onSubmit }: Props) {
  const { t } = useLang();
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <label>
        {t.start}
        <input type="datetime-local" step={1800} value={start} onChange={(e) => onStartChange(e.target.value)} />
      </label>
      <label>
        {t.duration}
        <select value={duration} onChange={(e) => onDurationChange(Number(e.target.value))}>
          {DURATION_OPTIONS.map((h) => (
            <option key={h} value={h}>
              {h} h
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={submitting}>
        {t.reserve}
      </button>
    </form>
  );
}
