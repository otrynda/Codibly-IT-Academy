import { useState } from "react";
import EnergyMix from "./components/EnergyMix";
import BestWindow from "./components/BestWindow";
import Reservations from "./components/Reservations";
import type { ChargingWindow } from "./api";

function App() {
  // Okno wybrane w BestWindow, przekazywane do formularza rezerwacji
  const [picked, setPicked] = useState<ChargingWindow | null>(null);

  return (
    <main>
      <h1>EV Charging Planner</h1>
      <EnergyMix />
      <BestWindow onPick={setPicked} />
      <Reservations prefill={picked} />
    </main>
  );
}

export default App;