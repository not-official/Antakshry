# Music providers • 2 January 2027

Decision for a free, noncommercial prototype. Official sources checked on this date. Published terms may change. Unknown means no permission or operational guarantee was established. No subscription, card or account was used.

## Decision

Search [MusicBrainz recordings](https://musicbrainz.org/doc/MusicBrainz_API/Search) by title, credited artist or release. The [public API](https://musicbrainz.org/doc/MusicBrainz_API) supports free noncommercial reads with identifying User-Agent and [one request per second](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting). Keep [CC0 core facts](https://musicbrainz.org/doc/About/Data_License) only. Avoid supplementary ratings, annotations and user tags. A recording identifier grants no audio or artwork rights. Show an external YouTube search for the artist and title, with no embed, claim of an exact match, extraction, clip, autoplay or synchronized stream.

Search [Wikimedia Commons](https://www.mediawiki.org/wiki/API:Imageinfo) for playable audio. Check the individual file's current metadata, format, ownership statement and [CC0 dedication](https://creativecommons.org/publicdomain/zero/1.0/) before playback. CC0 permits performance, adaptation and reuse including games. [Direct linking](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) is possible but discouraged at scale. Respect [API usage guidelines](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_API_Usage_Guidelines). Credit creators and link the file and license. Community claims can be incorrect. Do not infer clear title, performer consent or rights in embedded works from an index. Exclude uncertain sources and require human rights review before public distribution.

## Evidence and exclusions

| Service and official evidence | Access and limits | Search and media | Decision |
|---|---|---|---|
| [Apple iTunes](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/index.html) and [search parameters](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/Searching.html) | Public search, historical guidance around 20 calls/minute, no key for searches | Regional storefront, song, artist, album, previews and covers | Promotion-only conditions exclude our entertainment use. No art, preview, cache or game integration. |
| [Spotify policy](https://developer.spotify.com/policy) and [quotas](https://developer.spotify.com/documentation/web-api/concepts/rate-limits) | App registration, OAuth, developer eligibility and rolling limits | Tracks, albums, artists, art. No guaranteed previews | Explicit game and visual synchronization prohibitions. No Spotify integration. |
| [Deezer terms](https://developers.deezer.com/termsofuse) and [registration discussion](https://en.deezercommunity.com/features-feedback-44/api-auth-impossible-80857) | App approval and noncommercial conditions. Current registration and quota unresolved | Catalog search, cover and preview fields where available | No verified approval for competitive playback, clipping or storage. |
| MusicBrainz | Public, no key or card. See above | Global discography. No audio | Selected core metadata. Reassess API access before monetization. |
| [Cover Art Archive](https://musicbrainz.org/doc/Cover_Art_Archive/API) | Release lookup without key. Handle 503 and redirects | MusicBrainz release images, no music | Access does not establish image licenses. Use original procedural art. |
| [Jamendo tracks](https://developer.jamendo.com/v3.0/tracks) and [terms](https://devportal.jamendo.com/api_terms_of_use) | Registered client ID, noncommercial developer access. Exact quotas and new registration untested | Independent music, image and audio links, track licenses | Insufficient blanket permission for synchronization or commercial game distribution. |
| [Openverse API](https://api.openverse.org/v1/) | Anonymous audio query succeeded. Quotas vary by authentication | License-filtered audio, origin links. Index entries are not rights verification | Evaluated as discovery only. Check upstream files directly. |
| [YouTube Data API](https://developers.google.com/youtube/data/determine_quota_cost), [policies](https://developers.google.com/youtube/terms/developer-policies), [iframe](https://developers.google.com/youtube/iframe_api_reference) | Data search requires a project and key. Default 100 search calls/day. Embed is separate | Video, channel and playlist search, thumbnails, official visible player with mobile gesture constraints | No audio isolation, caching, player modification or assumed game sync rights. External search link only. |
| [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) | Public CC0 structured facts, query service throttles | Artists and works, incomplete discographies. No recording rights | User-selectable metadata fallback. |
| Commons | Anonymous API, throttling and busy responses possible | Open media and field-specific evidence. Coverage is not equivalent to a streaming service | Selected for eligible, user-initiated audio only. |

## Assumptions and deployment limits

Mainstream and South Asian coverage is plausible for large stores, Spotify, Deezer and YouTube but was not measured under developer accounts. Jamendo, Commons and Openverse are better suited to independent or open material than exact chart hits. No storefront comparison is applicable to the global MusicBrainz index. No billing or card requirements are assumed for untested registration flows. Browser CORS support for rejected services is unverified. Server-side search avoids browser CORS dependencies. Direct HTML media support varies by device, codec and network. No competing playback, custom timestamps, persistent audio cache, protected streams or commercial cover reuse. Never treat another service's public URL as proof of a license.

## Live checks on 2 January 2027

The public MusicBrainz recording search used quoted artist credits. Totals below are reported hits from successful probes, including multiple versions, collaborations and namesakes. They do not measure unique songs, exact identity or licensed audio. Subsequent checks through the app adapter returned pages of up to 12 and occasionally hit 503s. Wikidata was checked separately where indicated.

| Artist query | MusicBrainz hits | Observed example or gap |
|---|---:|---|
| Frank Ocean | 436 | Poolside Convo / Self Control (Live at FYF) |
| The Weeknd | Busy | Wikidata returned six distinct results on the checked page including King of the Fall |
| Kendrick Lamar | 1,830 | Kick In The Door |
| Arctic Monkeys | 1,130 | Fake Tales of San Francisco |
| Taylor Swift | 2,927 | I’d Lie |
| Sajjan Raj Vaidya | 3 | Chitthi Bhitra |
| Sushant KC | 49 | Satayera |
| Bartika Eam Rai | 6 | Timi Ra, Ma |
| The Elements | 236 | Som voľný. Nepali band identity unconfirmed |
| Bipul Chettri | 0 | Bipul Chhetri also returned zero. Wikidata found an artist but no matching track in this test |
| Anuv Jain | 16 | Ocean |
| Arijit Singh | 711 | Chal Wahan Jaate Hain |

Commons keyword `music` yielded 11 eligible items in one probe. Two live browser contexts played Moral Berkarat (2021) and Ambient music test, Yamaha CK61 in the opening round. Lofi music 001 also played in a separate check. These observations describe current uploader metadata and browser playback. The app cannot independently authenticate ownership. Keyword results can include nonmusical recordings.

The local server streams only the current validated Commons file with no redirects or disk cache. A direct browser request returned 403 in testing. Same-origin delivery allows byte ranges and an identifying client header. Reject unknown sources, unsupported types, files above 70 MB, durations outside 10–900 seconds and files missing the required CC0 and own-work evidence. Never accept a client URL. Playback has no shared clock or custom clip selection. A failed preview permits progression.
