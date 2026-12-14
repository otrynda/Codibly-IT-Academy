import { useCallback, useEffect, useState } from "react";
import { getEnergyMix, type ChargingWindow } from "./api";
import Footer from "./components/layout/Footer";
import Header from "./components/layout/Header";
import Hero from "./components/layout/Hero";
import Ticker from "./components/layout/Ticker";
import BestWindow from "./features/energy/BestWindow";
import EnergyMix from "./features/energy/EnergyMix";
import ChargersMap from "./features/map/ChargersMap";
import Reservations, { type WindowRequest } from "./features/reservations/Reservations";
import { useApiData } from "./hooks/useApiData";
import { useChargers } from "./hooks/useChargers";
import { useStoredState } from "./hooks/useStoredState";
import { useTheme } from "./hooks/useTheme";
import { LangContext, LANGS, type Lang } from "./i18n";
import { readChoice, readPositiveInt } from "./lib/storage";

export default function App() {
  const [lang, setLang] = useStoredState<Lang>("lang", () => readChoice("lang", LANGS, "en"));
  const [theme, setTheme] = useTheme();
  const [chargerId, setChargerId] = useStoredState("chargerId", () => readPositiveInt("chargerId", 1));

  const { chargers, error: chargersError, loading: chargersLoading } = useChargers();
  const { data: days, error: mixError, loading: mixLoading } = useApiData(getEnergyMix);
  const [best, setBest] = useState<ChargingWindow | null>(null);
  const [windowRequest, setWindowRequest] = useState<WindowRequest | null>(null);

  const onBest = useCallback((w: ChargingWindow | null) => setBest(w), []);
  const onPick = useCallback(
    (w: ChargingWindow) => setWindowRequest((prev) => ({ window: w, id: (prev?.id ?? 0) + 1 })),
    [],
  );

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (chargers.length > 0 && !chargers.some((c) => c.id === chargerId)) {
      setChargerId(chargers[0].id);
    }
  }, [chargers, chargerId, setChargerId]);

  return (
    <LangContext.Provider value={lang}>
      <Header lang={lang} onLang={setLang} theme={theme} onTheme={setTheme} />
      <Ticker days={days} loading={mixLoading} />

      <main>
        <Hero days={days} loading={mixLoading} />
        <EnergyMix days={days} loading={mixLoading} error={mixError} />
        <BestWindow onPick={onPick} onResult={onBest} />
        <Reservations
          chargers={chargers}
          chargersLoading={chargersLoading}
          chargersError={chargersError}
          windowRequest={windowRequest}
          best={best}
          selectedId={chargerId}
          onSelect={setChargerId}
        />
        <ChargersMap chargers={chargers} loading={chargersLoading} selectedId={chargerId} onSelect={setChargerId} />
      </main>

      <Footer />
    </LangContext.Provider>
  );
}
