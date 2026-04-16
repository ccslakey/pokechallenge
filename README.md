# Pokédex 151

Single-page React + TypeScript app that loads the original 151 Pokémon from [PokéAPI](https://pokeapi.co/) and lets you filter them by name or type.

## Setup

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

## Decisions

- Vite + React + TypeScript keeps the setup fast and lightweight for a small client-side SPA.
- The app calls PokéAPI directly in the browser because the dataset is public and limited to the first 151 Pokémon.
- While a custom API or serving data locally would be able to serve this data in one call without needing promise.all, the complexity is not worth the value for a tiny demo project
- The downside of this tradeoff is that there is a bottleneck in the network request to pokeapi - one call to get pokemon and 151 calls to get details on those. This is mostly fine on faster connections but slower ones will feel some pain. For a smaller data set like this, the next step to reduce these calls is to prebuild the dataset and serve it locally. (I did something like that in this project where I scraped, bundled, and minified JSON data to ship with front end code: https://github.com/ccslakey/player-career-arc) For a larger data set, it could be better served by an API I control.
- Alternatively we could cache the normalized result in the browser. The first call will still be costly but repeat visits are nearly instant. PokéAPI’s docs explicitly recommend local caching.
- Filtering is intentionally simple: one text search, one single-select type filter, and immediate client-side updates.
- The app code is all currently contained in App.tsx, future improvements should include componetization and state held in a shared context.
- Click a pokemon card to hear its original battle cry!

