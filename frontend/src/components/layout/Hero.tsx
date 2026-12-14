import type { DayMix } from "../../api";
import { useLang } from "../../i18n";
import { Skeleton } from "../ui/Skeleton";
import Contours from "./Contours";

type Props = { days: DayMix[] | null; loading: boolean };

export default function Hero({ days, loading }: Props) {
  const { t } = useLang();
  const today = days?.[0]?.cleanEnergyPercent;
  return (
    <section className="hero">
      <Contours days={days} />
      <h1>
        EV Charging
        <br />
        Planner
      </h1>
      <div className="hero-stat">
        <span className="big">{loading ? <Skeleton className="hero-skeleton" /> : `${today ?? "--"}%`}</span>
        <span className="mono">{t.heroLabel}</span>
      </div>
      <p className="lead">{t.tagline}</p>
    </section>
  );
}
