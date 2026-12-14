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
- **Szkielety ładowania (skeleton loading):** zanim dane przyjdą (np. gdy serwer się budzi), w miejscu wykresów, kalendarza, list i wyniku wyszukiwania widać szare zarysy o tym samym kształcie, więc układ strony nie skacze. Czytniki ekranu słyszą „Ładowanie…”, a przy `prefers-reduced-motion` zarysy się nie animują.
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
- **Czas: API w UTC, interfejs w czasie UK.** Serwer i baza trzymają wszystko w UTC, żeby nie było problemów ze zmianą czasu. Frontend pokazuje czas Europe/London, bo dane i ładowarki są brytyjskie i użytkownik z innej strefy nie powinien widzieć przesuniętych godzin. Miks na 3 dni jest liczony dla dni kalendarzowych w UK (latem doba zaczyna się o 23:00 UTC, w dniu zmiany czasu ma 23 albo 25 godzin).
- **Błędy jako kody.** API zwraca `{ error, code }`, np. `code: "SLOT_TAKEN"`. Frontend tłumaczy kod na komunikat po polsku albo angielsku, a szczegóły błędów serwera i zewnętrznego API zostają w logach.
- **React + Vite, CSS pisany ręcznie.** Bez bibliotek komponentów i generatorów UI, żeby wygląd był własny, a kod mały i zrozumiały.
- **Mapa: Leaflet + OpenStreetMap + Nominatim.** Darmowe i bez kluczy API. Przy 80 ładowarkach pinezki się nakładały, więc dodałam klastry, a listę ograniczyłam do 10 najbliższych z opcją „Pokaż wszystkie”.
- **Hosting: Netlify (frontend) i Render (backend).** Oba mają darmowy plan i wdrażają się automatycznie po `git push` na `main`. Minus Rendera to usypianie serwera, opisane na górze.

## API

| Metoda | Endpoint | Opis |
| --- | --- | --- |
| GET | `/api/health` | Czy serwer działa (bez zapytania do bazy, żeby health checki nie budziły Neona) |
| GET | `/api/health/db` | Czy baza odpowiada (`503`, jeśli nie) |
| GET | `/api/energy/mix` | Miks energetyczny i % czystej energii na 3 dni (dni kalendarzowe w UK) |
| GET | `/api/energy/best-window?hours=1..6` | Najczystsze okno ładowania (`start`, `end`, `cleanEnergyPercent`, UTC) |
| GET | `/api/chargers` | Lista ładowarek z położeniem (`lat`, `lng`) |
| GET | `/api/busy-slots` | Zajęte terminy wszystkich ładowarek; `isMine` oznacza rezerwacje klienta z `X-Client-Id` |
| GET | `/api/reservations` | Rezerwacje bieżącego klienta (nagłówek `X-Client-Id`) |
| POST | `/api/reservations` | Nowa rezerwacja `{ chargerId, startsAt, durationHours }` |
| DELETE | `/api/reservations/:id` | Anulowanie własnej rezerwacji |

Zasady rezerwacji (sprawdzane na serwerze):

- `X-Client-Id` musi być UUID (frontend generuje go przez `crypto.randomUUID()`),
- start w przyszłości, najwyżej 7 dni do przodu, o pełnej godzinie albo o wpół do,
- czas ładowania od 1 do 6 godzin,
- najwyżej 5 nadchodzących rezerwacji na klienta (`409 RESERVATION_LIMIT`); licznik i zapis są w jednej transakcji z blokadą (`pg_advisory_xact_lock`) na identyfikator klienta, więc równoległe zapytania nie przekroczą limitu,
- kolizja z inną rezerwacją: `409 SLOT_TAKEN`, nieznana ładowarka: `404 CHARGER_NOT_FOUND`.

Każdy błąd ma postać `{ "error": "opis", "code": "KOD" }`. Gdy baza nie odpowiada (np. Neon się wybudza), API zwraca `503 DATABASE_UNAVAILABLE` zamiast czekać bez końca. API ma też limit zapytań na IP (120 na minutę, 20 na minutę dla zapisu) i CORS ograniczony do adresów z `CORS_ORIGIN`.

Typy żądań i odpowiedzi (oraz lista kodów błędów) są w jednym pliku `shared/api-types.d.ts`, z którego korzystają backend i frontend. To plik z samymi typami, więc nie zmienia sposobu budowania żadnej z części.

### Zmienne środowiskowe backendu

| Zmienna | Domyślnie | Opis |
| --- | --- | --- |
| `DATABASE_URL` | (wymagana) | adres bazy PostgreSQL |
| `PORT` | `3000` | port serwera |
| `CORS_ORIGIN` | localhost:5173 i adres z Netlify | dozwolone adresy frontendu, po przecinku |
| `TRUST_PROXY` | `1` | ile proxy stoi przed aplikacją (`1` dla Rendera, `false` bez proxy). Od tego zależy `req.ip`, czyli klucz limitu zapytań: sprawdź pole `ip=` w logach, czy to adres użytkownika, a nie proxy |
| `DB_POOL_MAX` | `10` | maksymalna liczba połączeń z bazą |
| `DB_CONNECTION_TIMEOUT_MS` | `10000` | jak długo czekać na połączenie z bazą |
| `DB_QUERY_TIMEOUT_MS` | `10000` | jak długo czekać na wynik zapytania (po stronie klienta, działa też przez pooler Neona) |

## Uruchomienie lokalne

Wymagania: Node.js 24+ (wersja w `.nvmrc`) i baza PostgreSQL (np. darmowy projekt na Neon).

```bash
# backend
cd backend
npm install
# skopiuj backend/.env.example do backend/.env i wpisz swój DATABASE_URL
npm run db:migrate   # tworzy tabele (db/migrations/*.sql, każda migracja wykonuje się raz)
npm run db:seed      # dodaje albo aktualizuje 80 ładowarek (można uruchamiać wielokrotnie)
npm run dev          # http://localhost:3000

# frontend (drugi terminal)
cd frontend
npm install
# opcjonalnie skopiuj frontend/.env.example do frontend/.env
npm run dev          # http://localhost:5173
```

### Docker

Całą aplikację (PostgreSQL, migracje, backend, frontend) można uruchomić jednym poleceniem, bez instalowania Node ani bazy:

```bash
docker compose up --build
# frontend: http://localhost:8080, API: http://localhost:3000/api/health
```

Obrazy budują się z katalogu głównego repozytorium (oba importują typy z `shared/`):

| Obraz | Polecenie | Zawartość |
| --- | --- | --- |
| backend | `docker build -f backend/Dockerfile .` | skompilowany `dist/` i tylko zależności produkcyjne, użytkownik bez uprawnień roota, healthcheck `/api/health` |
| migracje | `docker build -f backend/Dockerfile --target migrate .` | jednorazowo uruchamia `db:migrate` i `db:seed` |
| frontend | `docker build -f frontend/Dockerfile --build-arg VITE_API_URL=... .` | build Vite serwowany przez nginx (`frontend/nginx.conf`) |

`VITE_API_URL` jest wpisywany do plików JS podczas budowania, dlatego to argument budowania, a nie zmienna przy uruchomieniu. Pliki `.env` nie trafiają do obrazów (`.dockerignore`). CI buduje wszystkie trzy obrazy przy każdym pushu.

## Testy

Uruchomienie: `npm test` w folderze `backend` i w folderze `frontend` (Vitest). Testy nie potrzebują bazy danych ani internetu. W obu folderach są też `npm run lint`, `npm run typecheck` i `npm run format:check` (Prettier). GitHub Actions (`.github/workflows/ci.yml`) uruchamia to wszystko plus build, testy e2e i budowanie obrazów Dockera przy każdym pushu i pull requeście.

Testuję logikę, w której błąd dałby użytkownikowi złą odpowiedź, a nie wygląd strony:

- **Obliczenia energii** (`backend/test/energy/energyCalculations.test.ts`): udział czystej energii (tylko biomasa, atom, woda, wiatr, słońce), średni miks dnia, podział danych na dni i algorytm najlepszego okna (długość okna, remis, za mało danych, dziura w danych). To sedno zadania: jeśli tu jest błąd, użytkownik ładuje w złym czasie.
- **Serwis i klient energii** (`backend/test/energy/`: `energyService.test.ts`, `carbonIntensityClient.test.ts`, `ukTime.test.ts`): dni kalendarzowe w UK latem, zimą i w dniu zmiany czasu, cache, timeout i sprawdzanie odpowiedzi zewnętrznego API.
- **API** (`backend/test/api.test.ts`, supertest; sterownik `pg` i serwis energii zamockowane, a `src/core/db.ts` działa naprawdę): walidacja, limity, transakcja z blokadą i `ROLLBACK` przy błędzie, zamiana błędów Postgresa na `409` / `404`, `503` przy niedostępnej bazie, anulowanie tylko własnych rezerwacji, błędy w JSON bez szczegółów serwera, CORS. To pilnuje umowy między frontendem a backendem.
- **Przepływ rezerwacji** (`frontend/src/features/reservations/Reservations.test.tsx`, Testing Library, API zamockowane): szkielety do pierwszego załadowania (bez fałszywego „Brak rezerwacji”), kliknięcie godziny w kalendarzu → „Zarezerwuj” → komunikat i rezerwacja na liście; konflikt, błąd odświeżania po udanej rezerwacji, anulowanie, wypełnienie formularza najczystszym oknem.
- **Czas UK i kalendarz** (`frontend/src/lib/ukTime.test.ts`, `features/reservations/*.test.ts(x)`): przeliczanie czasu UK na UTC, stany komórek kalendarza, obsługa klawiaturą, lista rezerwacji. Błąd o godzinę oznaczałby rezerwację ładowarki w złym terminie.
- **Odczyt z `localStorage`, komunikaty błędów i konfiguracja** (`lib/storage.test.ts`, `i18n/i18n.test.ts`, `backend/test/core/config.test.ts`).
- **Stany ładowania** (`hooks/useApiData.test.ts`, `components/ui/Skeleton.test.tsx`, `features/energy/EnergyMix.test.tsx`): ładowanie → dane albo błąd, przerwanie zapytania po zamknięciu komponentu, szkielety ukryte przed czytnikami ekranu i dopasowane do wybranego wykresu.
- **E2E w prawdziwej przeglądarce** (`frontend/e2e/app.e2e.ts`, Playwright + Chromium, `npm run test:e2e`): produkcyjny build (`vite preview`), a odpowiedzi API, geokodowanie i kafelki mapy obsługuje sama przeglądarka (`e2e/mockApi.ts`), więc nie trzeba backendu ani internetu. Sprawdzam: szkielety ładowania przy wstrzymanym API, miks energii i najczystszy dzień, rezerwację z kalendarza i jej anulowanie, wypełnienie formularza najczystszym oknem, polski komunikat o konflikcie, obsługę kalendarza klawiaturą i najbliższą ładowarkę dla adresu. Za pierwszym razem trzeba pobrać przeglądarkę: `npx playwright install chromium`. `E2E_SCREENSHOTS=1` zapisuje zrzut ekranu każdego testu w `test-results/`.

Nakładające się rezerwacje blokuje sama baza (`EXCLUDE` constraint).

## Struktura projektu

```
shared/
  api-types.d.ts       typy JSON-a wymienianego przez frontend i backend, kody błędów
docker-compose.yml     PostgreSQL + migracje + backend + frontend
backend/
  Dockerfile           obraz backendu (i etap "migrate")
  db/migrations/       schemat bazy (tabele, EXCLUDE constraint, indeksy), seed.sql (80 ładowarek)
  scripts/db.ts        npm run db:migrate / db:seed
  src/app.ts           aplikacja Express (middleware, routery), server.ts: start i zamykanie
  src/core/            konfiguracja, stałe, pula połączeń i transakcje, kody błędów, middleware
  src/energy/          Carbon Intensity API (cache, timeout), obliczenia, endpointy energii
  src/chargers/        endpoint ładowarek
  src/reservations/    walidacja, zapytania SQL (repository), endpointy rezerwacji
  test/                testy backendu (podfoldery jak w src/)
frontend/
  Dockerfile           build Vite + nginx (nginx.conf)
  e2e/                 testy Playwright (app.e2e.ts) i atrapa API w przeglądarce (mockApi.ts)
frontend/src/
  App.tsx, main.tsx    układ strony i stan wspólny dla sekcji
  api/                 klient HTTP (client.ts) i funkcje endpointów (index.ts)
  components/layout/   Header, Hero, Ticker, Footer, Contours
  components/ui/       ErrorText, Skeleton (szkielety ładowania)
  features/energy/     EnergyMix, BestWindow, kolory źródeł energii
  features/reservations/ Reservations, ChargerSearch, WeekCalendar, BookingForm, MyReservations, useReservations
  features/map/        ChargersMap, RealMap (Leaflet)
  hooks/               useApiData, useChargers, useStoredState, useTheme
  i18n/                teksty EN / PL (en.ts, pl.ts) i tłumaczenie kodów błędów
  lib/                 stałe, czas UK, bezpieczny odczyt z localStorage
  styles/              index.css, skeleton.css
```

## Dalsze kroki

- `GET /api/chargers?near=lat,lng&limit=10`, żeby najbliższe ładowarki liczył serwer.
- `GET /api/busy-slots?chargerId=&from=&to=`, żeby klient nie pobierał dostępności wszystkich ładowarek, plus indeks na `reservations(charger_id, starts_at)`.
- Filtr „wolne w wybranym oknie” dla ładowarek.

## Źródła

- Dane o energii: Carbon Intensity API, National Energy System Operator (NESO)
- Mapa: © autorzy OpenStreetMap, biblioteka Leaflet
- Geokodowanie: Nominatim / © autorzy OpenStreetMap
