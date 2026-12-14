import { createContext, useContext } from "react";

export type Lang = "en" | "pl";

const texts = {
  en: {
    tagline: "Charge your EV when the UK grid is cleanest.",
    heroLabel: "clean grid today",
    themeDark: "Dark mode",
    themeLight: "Light mode",
    mixTitle: "UK energy mix",
    mixLoading: "Loading energy mix… (the server may need ~50 s to wake up)",
    mixError: "Could not load energy mix",
    clean: "clean",
    viewRings: "Rings",
    viewBars: "Bars",
    days: ["Today", "Tomorrow", "Day after tomorrow"],
    bestTitle: "Best time to charge",
    chargingTime: "Charging time",
    find: "Find cleanest window",
    searching: "Searching…",
    avgClean: "Average clean energy",
    reserveWindow: "Reserve a charger for this window",
    mapTitle: "Chargers on the map",
    yourAddress: "Your address",
    addressPlaceholder: "e.g. 10 Downing Street, London",
    destination: "Charger",
    route: "Check distance",
    gmaps: "Open route in Google Maps ↗",
    routing: "Searching…",
    routeHere: "Route here",
    notFound: "Address not found.",
    noRoute: "Could not find a route.",
    distance: "Distance in a straight line",
    driveTime: "Driving time",
    reserveTitle: "Reserve a charger",
    charger: "Charger",
    start: "Start",
    duration: "Duration",
    reserve: "Reserve",
    created: "Reservation created!",
    conflict: "This charger is already booked at that time. Pick another time or charger.",
    busy: "Busy",
    mine: "My reservations",
    none: "No reservations yet.",
    cancel: "Cancel",
  },
  pl: {
    tagline: "Ładuj auto wtedy, gdy brytyjska sieć jest najczystsza.",
    heroLabel: "czystej energii dziś",
    themeDark: "Tryb ciemny",
    themeLight: "Tryb jasny",
    mixTitle: "Miks energii w UK",
    mixLoading: "Ładowanie miksu energii… (serwer może potrzebować ok. 50 s na start)",
    mixError: "Nie udało się pobrać miksu energii",
    clean: "czystej",
    viewRings: "Koła",
    viewBars: "Paski",
    days: ["Dziś", "Jutro", "Pojutrze"],
    bestTitle: "Najlepszy czas na ładowanie",
    chargingTime: "Czas ładowania",
    find: "Znajdź najczystsze okno",
    searching: "Szukam…",
    avgClean: "Średni udział czystej energii",
    reserveWindow: "Zarezerwuj ładowarkę na to okno",
    mapTitle: "Ładowarki na mapie",
    yourAddress: "Twój adres",
    addressPlaceholder: "np. 10 Downing Street, London",
    destination: "Ładowarka",
    route: "Sprawdź odległość",
    gmaps: "Otwórz trasę w Google Maps ↗",
    routing: "Szukam…",
    routeHere: "Trasa tutaj",
    notFound: "Nie znaleziono adresu.",
    noRoute: "Nie udało się wyznaczyć trasy.",
    distance: "Odległość w linii prostej",
    driveTime: "Czas jazdy",
    reserveTitle: "Zarezerwuj ładowarkę",
    charger: "Ładowarka",
    start: "Początek",
    duration: "Czas",
    reserve: "Zarezerwuj",
    created: "Rezerwacja utworzona!",
    conflict: "Ta ładowarka jest wtedy zajęta. Wybierz inny czas albo ładowarkę.",
    busy: "Zajęta",
    mine: "Moje rezerwacje",
    none: "Brak rezerwacji.",
    cancel: "Anuluj",
  },
};

export const FUEL_NAMES: Record<Lang, Record<string, string>> = {
  en: {},
  pl: {
    wind: "wiatr", solar: "słońce", hydro: "woda", nuclear: "atom", biomass: "biomasa",
    gas: "gaz", coal: "węgiel", imports: "import", other: "inne",
  },
};

export type Texts = (typeof texts)["en"];

export const LangContext = createContext<Lang>("en");

export function useLang() {
  const lang = useContext(LangContext);
  return {
    lang,
    t: texts[lang] as Texts,
    locale: lang === "pl" ? "pl-PL" : "en-GB",
  };
}

export function formatLocal(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(locale, {
    timeZone: "Europe/London",
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

export function chargerLabel(name: string, lang: Lang): string {
  return lang === "pl" ? name.replace(/^Charger\b/, "Ładowarka") : name;
}
