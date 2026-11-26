# Murtoyhtälöt – harjoitussovellus

Suomenkielinen harjoitussovellus yläkoululaiselle: ensimmäisen asteen yhtälöt, joissa x on murtolausekkeessa.
Toimii selaimessa ja puhelimella ilman kirjautumista tai palvelinta.

## Käynnistys

```bash
npm install
npm run dev      # kehityspalvelin, http://localhost:5173
npm test         # laskentamoottorin testit
npm run build    # tuotantoversio kansioon dist/
```

## Julkaisu GitHub Pagesiin

1. Vie projekti GitHubiin (haara `main`).
2. Repon asetuksissa: **Settings → Pages → Source: GitHub Actions**.
3. Jokainen push `main`-haaraan ajaa testit ja julkaisee sovelluksen (`.github/workflows/deploy.yml`).

## Tehtävien lisääminen

Tehtävät ovat tiedostossa [`src/data/tehtavat.ts`](src/data/tehtavat.ts).
Lisää valmis tehtävä tason `tehtavat`-listaan, esim. `yhtalo5(3, 4, 5, 2)` = 3x/4 + 5 = 2.
Tehtävät arvotaan aina (valmiista listasta tai `uusi()`-generaattorilla), eikä 10 viimeisintä tehtävää toistu heti.

## Rakenne

- `src/math/frac.ts` – tarkat murtoluvut ja vastausten jäsennys (−1/2, −0,5, -0.5 …)
- `src/math/equation.ts` – yhtälön askeleet, vihjeet, perustelut ja koko ratkaisu
- `src/pages/Ohje.tsx` – ohjesivu
- `src/pages/Harjoittelu.tsx` – harjoittelu
