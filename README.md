# EV Charging Planner

Aplikacja webowa, która pomaga kierowcom w Wielkiej Brytanii ładować samochód elektryczny wtedy, gdy w sieci jest najwięcej czystej energii.
Zadanie rekrutacyjne do **Codibly IT Academy 2026/27**.

- **Aplikacja:** https://codibly-it-academy.netlify.app
- **API:** https://codibly-it-academy.onrender.com

> Backend działa na darmowym planie Render i usypia po ok. 15 minutach bez ruchu.
> Pierwsze zapytanie po uśpieniu może trwać **do ok. 50 sekund**, zanim serwer się obudzi.

## Funkcje

- **Miks energetyczny UK na 3 dni** (dziś, jutro, pojutrze): średni udział każdego źródła i procent czystej energii (biomasa, atom, woda, wiatr, słońce). Wykresy kołowe albo słupkowe; najczystszy dzień jest wyróżniony.
- **Najlepszy czas ładowania:** wybierasz czas ładowania od 1 do 6 godzin, a aplikacja szuka okna w ciągu najbliższych dwóch dni z najwyższym średnim udziałem czystej energii. Jednym kliknięciem przenosisz to okno do formularza rezerwacji.
- **Rezerwacja ładowarek:** 80 ładowarek w całej Wielkiej Brytanii z krótkimi kodami (np. `LDN-03`), wyszukiwarka po mieście lub kodzie, tygodniowy kalendarz dostępności każdej ładowarki (wolne / zajęte / twoje / najczystsze okno), rezerwacja przez kliknięcie godziny startu, ochrona przed nakładaniem się rezerwacji (`409 Conflict`), lista i anulowanie własnych rezerwacji. Każda przeglądarka dostaje anonimowy identyfikator klienta (`X-Client-Id`).
- **Ładowarki na mapie:** OpenStreetMap ograniczona do Wielkiej Brytanii, pinezki grupowane w klastry (`leaflet.markercluster`). Zoom kółkiem myszy włącza się dopiero po kliknięciu lub przeciągnięciu mapy, żeby nie przejmował przewijania strony. Po wpisaniu miasta lub adresu widać 10 najbliższych ładowarek (odległość w linii prostej), a „Pokaż wszystkie” doładowuje resztę przy przewijaniu. Filtr mocy (11 / 22 / 50 / 150 kW) i link do trasy w Google Maps. Wybór ładowarki w rezerwacji podświetla ją na mapie i odwrotnie.
- **Jasny / ciemny motyw** i interfejs **po polsku / angielsku**. Wybrany czas ładowania, najczystsze okno i formularz rezerwacji są zapamiętywane po odświeżeniu strony.
- **Wszystkie godziny są w czasie UK (Europe/London)**, bo ładowarki i dane o sieci są brytyjskie. API działa w UTC.

## Technologie

| Część | Technologia |
| --- | --- |
| Frontend | React, TypeScript, Vite, ręcznie pisany CSS, Leaflet + react-leaflet, d3-contour (linie warstwicowe w nagłówku) |
| Backend | Node.js, Express, TypeScript |
| Baza danych | PostgreSQL na Neon (ochrona przed nakładaniem się rezerwacji przez `EXCLUDE` constraint) |
| Hosting | Netlify (frontend), Render (backend) |
| Testy | Vitest, supertest |
| Dane | [Carbon Intensity API](https://carbonintensity.org.uk/) (NESO), geokodowanie [Nominatim](https://nominatim.org/) (OpenStreetMap) |

## Najważniejsze decyzje

- **Monorepo (`backend/` + `frontend/`) i TypeScript po obu stronach.** Jeden język i jedno repo: typy odpowiedzi API wyglądają tak samo w obu częściach, a całe zadanie da się sprawdzić w jednym miejscu.
- **Node.js + Express na backendzie.** Mała, prosta biblioteka, wystarczająca do kilku endpointów. Nie potrzebowałam ciężkiego frameworka, a łatwiej mi było zrozumieć każdą linijkę.
- **Obliczenia na backendzie, nie w przeglądarce.** Backend pobiera dane z Carbon Intensity API, liczy średni miks i najlepsze okno, a frontend tylko je wyświetla. Logika jest w jednym miejscu, da się ją przetestować bez przeglądarki i frontend nie zależy od zewnętrznego API.
- **Algorytm najlepszego okna: przesuwane okno po półgodzinach.** Dane przychodzą co 30 minut, więc okno N godzin to 2N kolejnych przedziałów. Sprawdzam każde możliwe okno w ciągu 48 godzin i wybieram to z najwyższą średnią. Danych jest najwyżej 96, więc proste rozwiązanie jest wystarczająco szybkie i łatwe do sprawdzenia testami. Przy remisie wygrywa wcześniejsze okno.
- **PostgreSQL na Neon.** Rezerwacje to dane relacyjne (ładowarka ↔ rezerwacja), a Postgres ma `EXCLUDE` constraint z `btree_gist`. Dzięki temu to baza gwarantuje, że dwie rezerwacje tej samej ładowarki się nie nałożą, także przy dwóch równoczesnych zapytaniach. Backend zamienia ten błąd na `409 Conflict`.
- **Anonimowy identyfikator klienta zamiast logowania.** Zadanie nie wymaga kont, więc każda przeglądarka dostaje losowe id w `localStorage` i wysyła je w nagłówku `X-Client-Id`. Dzięki temu widzisz i anulujesz tylko swoje rezerwacje bez budowania całego systemu logowania.
- **Czas: API w UTC, interfejs w czasie UK.** Serwer i baza trzymają wszystko w UTC, żeby nie było problemów ze zmianą czasu. Frontend pokazuje czas Europe/London, bo dane i ładowarki są brytyjskie i użytkownik z innej strefy nie powinien widzieć przesuniętych godzin.
- **React + Vite, CSS pisany ręcznie.** Bez bibliotek komponentów i generatorów UI, żeby wygląd był własny, a kod mały i zrozumiały.
- **Mapa: Leaflet + OpenStreetMap + Nominatim.** Darmowe i bez kluczy API. Przy 80 ładowarkach pinezki się nakładały, więc dodałam klastry, a listę ograniczyłam do 10 najbliższych z opcją „Pokaż wszystkie”.
- **Hosting: Netlify (frontend) i Render (backend).** Oba mają darmowy plan i wdrażają się automatycznie po `git push` na `main`. Minus Rendera to usypianie serwera, opisane na górze.

## API

| Metoda | Endpoint | Opis |
| --- | --- | --- |
| GET | `/api/energy/mix` | Miks energetyczny i % czystej energii na 3 dni |
| GET | `/api/energy/best-window?hours=1..6` | Najczystsze okno ładowania (`start`, `end`, `cleanEnergyPercent`, UTC) |
| GET | `/api/chargers` | Lista ładowarek |
| GET | `/api/busy-slots` | Zajęte terminy wszystkich ładowarek |
| GET | `/api/reservations` | Rezerwacje bieżącego klienta (nagłówek `X-Client-Id`) |
| POST | `/api/reservations` | Nowa rezerwacja `{ chargerId, startsAt, durationHours }`; `409` przy kolizji |
| DELETE | `/api/reservations/:id` | Anulowanie własnej rezerwacji |

## Uruchomienie lokalne

Wymagania: Node.js 20+ i baza PostgreSQL (np. darmowy projekt na Neon).

```bash
# backend
cd backend
npm install
# skopiuj backend/.env.example do backend/.env i wpisz swój DATABASE_URL
# utwórz tabele i dodaj ładowarki (np. w SQL Editorze Neona albo przez psql):
#   psql "$DATABASE_URL" -f db/schema.sql
#   psql "$DATABASE_URL" -f db/seed.sql
npm run dev          # http://localhost:3000

# frontend (drugi terminal)
cd frontend
npm install
# opcjonalnie skopiuj frontend/.env.example do frontend/.env
npm run dev          # http://localhost:5173
```

## Testy

Uruchomienie: `npm test` w folderze `backend` i w folderze `frontend` (Vitest). Testy nie potrzebują bazy danych ani internetu.

Testuję logikę, w której błąd dałby użytkownikowi złą odpowiedź, a nie wygląd strony:

- **Obliczenia energii** (`backend/test/energyCalculations.test.ts`): udział czystej energii (tylko biomasa, atom, woda, wiatr, słońce), średni miks dnia, podział danych na dni i algorytm najlepszego okna (długość okna, remis, za mało danych). To sedno zadania: jeśli tu jest błąd, użytkownik ładuje w złym czasie.
- **API** (`backend/test/api.test.ts`, supertest, serwis energii zamockowany): `hours` musi być od 1 do 6, odpowiedzi `400` / `502`, wymagany nagłówek `X-Client-Id`, brak rezerwacji w przeszłości i dłuższych niż 6 godzin. To pilnuje umowy między frontendem a backendem.
- **Czas UK** (`frontend/src/ukTime.test.ts`): przeliczanie czasu UK na UTC, łącznie z czasem letnim i dniem zmiany czasu. Błąd o godzinę oznaczałby rezerwację ładowarki w złym terminie.

Nakładające się rezerwacje blokuje sama baza (`EXCLUDE` constraint), co sprawdziłam ręcznie (`409 Conflict`).

## Struktura projektu

```
backend/    API w Express (obliczenia energii, rezerwacje, dostęp do bazy)
  db/       schema.sql (tabele + EXCLUDE constraint), seed.sql (80 ładowarek)
  test/     testy backendu
frontend/   Aplikacja React (src/components: EnergyMix, BestWindow, Reservations, ChargersMap, RealMap, Contours)
```

## Dalsze kroki

- Trzymać współrzędne ładowarek (`lat`, `lng`) w bazie zamiast we frontendzie (`src/chargerCoords.ts`).
- `GET /api/chargers?near=lat,lng&limit=10`, żeby najbliższe ładowarki liczył serwer.
- `GET /api/busy-slots?chargerId=&from=&to=`, żeby klient nie pobierał dostępności wszystkich ładowarek, plus indeks na `reservations(charger_id, starts_at)`.
- Filtr „wolne w wybranym oknie” dla ładowarek.

## Źródła

- Dane o energii: Carbon Intensity API, National Energy System Operator (NESO)
- Mapa: © autorzy OpenStreetMap, biblioteka Leaflet
- Geokodowanie: Nominatim / © autorzy OpenStreetMap
