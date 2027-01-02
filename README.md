# ANTAKSHRY

Your song. My move.

A local, guest-first music card game for two. See [development](DEVELOPMENT.md) for Node 24.14+, workspace installation and tests. From an installed checkout run `corepack.cmd pnpm dev` on Windows. Open [localhost](http://localhost:3000) in two separate browser profiles. Create a Taste Duel with Play a Friend, join by code in the other profile, ready both guests and start.

- **Catalog** searches real recordings. Choose Artist, Album or Title to narrow results. Switch MusicBrainz to Wikidata if the service is busy. These cards open an external YouTube search. Return and confirm listening before time runs out.
- **Open audio** searches Commons for user-declared CC0 originals. Try `music`, tap play on a result, select its title and lock. Choose different tracks on each device. Playback is independent and requires internet.
- **Library** brings back favorites and previous picks. **Demos** keeps all 40 original loops available without an external service. Genre Wars uses these tagged tracks.

See [music providers and live coverage](docs/MUSIC_PROVIDERS.md) for rights, limitations and actual searches. No API keys or subscriptions required.
