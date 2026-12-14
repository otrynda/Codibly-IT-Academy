import type { DayMix } from "../../api";
import { FUEL_NAMES, useLang } from "../../i18n";
import { Skeleton } from "../ui/Skeleton";

const SKELETON_WIDTHS = ["9ch", "12ch", "8ch", "11ch", "10ch", "9ch", "12ch", "8ch"];

type Props = { days: DayMix[] | null; loading: boolean };

export default function Ticker({ days, loading }: Props) {
  const { lang } = useLang();

  if (loading) {
    return (
      <div className="ticker" aria-hidden="true">
        <div className="ticker-skeleton">
          {SKELETON_WIDTHS.map((width, i) => (
            <Skeleton key={i} width={width} />
          ))}
        </div>
      </div>
    );
  }

  const mix = days?.[0]?.mix.filter((f) => f.perc > 0) ?? [];
  if (mix.length === 0) return <div className="ticker" />;
  const items = mix.map((f) => `${(FUEL_NAMES[lang][f.fuel] ?? f.fuel).toUpperCase()} ${f.perc}%`);
  const row = [...items, ...items, ...items];
  return (
    <div className="ticker" aria-hidden="true">
      <div className="track">
        {[...row, ...row].map((text, i) => (
          <span key={i}>{text} ●</span>
        ))}
      </div>
    </div>
  );
}
