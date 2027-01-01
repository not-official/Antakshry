# Design system

## Phase 3 implementation

The playable edition uses near-black #0A0A0C, paper-white #F5F5F7, dark surfaces #151519 and #202026, lime #C8FF3D and violet #A78BFA. The mobile table uses an angular monogram, six custom avatars, fanned collectible sleeves, procedural SVG covers, foil light and patterned backs. Local font fallbacks keep first launch independent of a font service. See [styles](../apps/web/app/style.css) and [artwork](../apps/web/app/art.tsx).

## Original design proposal

## A table of record sleeves

Make the song card the visual signature. A square sleeve sits above a paper strip carrying the song and artist. A semicircular thumb cutout on the strip echoes a record jacket. A face-down sleeve uses a printed groove pattern independent of the hidden track. Reserve that silhouette for music.

Use a deep blue playing surface with warm paper cards. Keep room controls quiet. A player's next move should be easier to find than the score.

| Proposed token | Value | Use |
|---|---|---|
| Table | `#18265B` | Main surface and text on light controls |
| Paper | `#FFF6E5` | Track information and text on the table |
| Mango | `#FFCA58` | Primary action with Table text |
| Guava | `#FF879C` | Selected edge, paired with a check and label |
| Mist | `#C8D8FF` | Secondary text on Table |

Try Space Grotesk for short headings and a system sans-serif for controls. Test Noto Sans Devanagari fallback for multilingual titles. Verify font licenses and contrast before shipping. Start body copy at 16 CSS pixels with comfortable line spacing. Preserve original scripts and allow long titles to wrap.

## Phone layout

Proposed Taste Duel submission screen using fictional metadata.

```text
‹ Room                     Rules

Taste Duel
Pick a song for this round

      ┌─────────────────┐
      │                 │
      │     Sleeve      │
      │                 │
      ├────────◡────────┤
      │ Rain on Patan   │
      │ The Courtyard   │
      └─────────────────┘

          Change song

     [ Play this card ]
```

Keep the challenge visible above the selection. Anchor the main action within thumb reach, respecting safe areas and the on-screen keyboard. Let short screens scroll without obscuring focus. On wider screens place the challenge beside the cards and keep the action near the selection.

## Reusable interaction patterns

- **Song card** shows title, artist, permitted attribution and optional artwork. Offer a text-first fallback when artwork is unavailable. Separate preview controls from selection to avoid nested buttons.
- **Choice group** uses labeled native controls for votes, predictions and guesses when their selection rules match. Show selection through text and shape as well as color.
- **Round status** distinguishes “Sending…”, “Card played” and “Reconnecting…”. Announce meaningful changes politely. Never announce private activity to opponents.
- **Reveal** uses a short sleeve turn only after the server authorizes display. Reduced motion swaps content immediately. Never mount hidden answers for an animation.
- **Search** distinguishes no matches, unavailable tracks and provider failure. Preserve the selection after recoverable errors.

## Review checklist

Test at 320 CSS pixels, landscape, enlarged text and keyboard-only navigation. Aim for 44 by 44 CSS pixel touch targets, visible focus and WCAG 2.2 AA contrast. Support tap alternatives to dragging. Check screen reader order, focus restoration after dialogs and no forced audio. Test missing artwork, long multilingual names, slow networks and standalone display. Confirm visual direction in playtests before treating tokens as final.
