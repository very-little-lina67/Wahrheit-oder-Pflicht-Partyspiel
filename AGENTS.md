# Projektregeln (Wahrheit oder Pflicht)

## Verbindliche Filter-Regel (dauerhaft)
- Der jugendfreie Filter und Schimpfwortfilter in **`js/content-filter.js`** und **`lib/content-filter.mjs`** bleiben **dauerhaft unverändert**.
- An diesen beiden Dateien sowie an der zugehörigen Kinderschutz-Durchsetzung in `lib/lobby-policy.mjs` dürfen **keine Änderungen, Abschwächungen oder Umgehungen** vorgenommen werden.
- Alle Kinder- & Familienmodi (`kids`, `silvester_kids`) müssen jederzeit server- und clientseitig durch diesen Filter geschützt bleiben.

## Verbindliche Geburtsdatum-Regel
- Das Geburtsdatum (`birthDate`) eines Kontos darf **nur einmalig** über `/api/user/set-birthday` eingetragen werden.
- Nach dem Speichern ist es server- und clientseitig **dauerhaft gesperrt** und darf nicht mehr geändert werden.
