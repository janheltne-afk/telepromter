# 🎙️ Podcast Teleprompter

En enkel og rask teleprompter i nettleseren, laget for innspilling av podcast-episoder på opptil en time (og lengre).

## Funksjoner

- **Lim inn store tekster** – håndterer manus på titusenvis av ord
- **Automatisk lagring** – alt lagres lokalt i nettleseren mens du skriver
- **Flere manus** – lag ett manus per episode, med tittel og oversikt i sidepanelet
- **Redigering rett i appen** – endre teksten når som helst
- **Eksport/import** – ta sikkerhetskopi av alle manus som én fil
- **Smart rullefart** – farten beregnes ut fra taletempoet ditt (ord/min), så tidsestimatet stemmer med episodelengden
- **Tidsur og fremdrift** – ser tid brukt og gjenstående tid mens du leser
- **Speilvending** – for bruk med teleprompterglass
- **Holder skjermen våken** under opptak (Wake Lock)

## Hurtigtaster i prompteren

| Tast          | Funksjon               |
|---------------|------------------------|
| Mellomrom     | Start / pause          |
| ↑ / ↓         | Raskere / saktere      |
| + / −         | Større / mindre tekst  |
| M             | Speilvend              |
| Home          | Hopp til start         |
| PgUp / PgDn   | Hopp bakover / fremover|
| Esc           | Tilbake til redigering |

I redigeringen: **Ctrl+Enter** starter prompteren.

## Kjør lokalt

Åpne `index.html` i nettleseren – det er alt. Ingen byggetrinn, ingen avhengigheter.

## Publiser på Vercel

1. Gå til [vercel.com/new](https://vercel.com/new) og logg inn med GitHub
2. Velg dette repoet (`telepromter`)
3. Trykk **Deploy** – ingen innstillinger trengs (statisk side)

## Om lagring

Manusene lagres i nettleserens `localStorage` på den maskinen du bruker. Det betyr:

- Ingen konto eller database trengs – alt fungerer med en gang
- Manusene følger nettleseren/maskinen, ikke kontoen din
- Bruk **Eksporter**-knappen jevnlig for sikkerhetskopi, og **Importer** for å flytte manus til en annen maskin

Trenger du synkronisering mellom flere enheter senere, kan lagringen utvides med Supabase.
