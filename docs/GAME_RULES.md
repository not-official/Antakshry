# ANTAKSHRY • Launch rules

**Confirmed** describes the supplied rules. **Proposed** fills operational gaps for playtesting. [Decisions](DECISIONS.md) tracks approvals. See [worked matches](MATCH_EXAMPLES.md), [state machine](GAME_STATE_MACHINE.md) and [exceptions](EDGE_CASES.md).

## Taste Duel · confirmed

Two players choose 3, 5 or 7 rounds before play. Each round starts with a selection timer of 60 seconds by default. There is no genre or prompt restriction.

1. Each player secretly picks and locks one song. Neither can inspect the other card before both locks.
2. Flip both cards together. Both players listen to both songs.
3. Each privately votes for the song they prefer, including their own if preferred, and predicts which of the two cards their opponent will choose. These are separate judgments. They may name the same card.
4. Lock both votes and both predictions before disclosing any of them. Compare predictions to actual votes, never to the other prediction. Reveal choices and points together.
5. Add round points to each player's total. Play all configured rounds. Highest total wins. Equal totals draw without a tiebreak.

For player A, add one if B voted for A's song and one if A predicted B's vote correctly. Otherwise each component earns zero. Exchange A and B for B's score. Scores range from 0 to 2 per player per round, independently. Maximum totals are 6, 10 and 14. Both players can earn two, or both can earn zero.

**Proposed interaction.** Draft locally, then throw the card with a swipe or button. Confirm the lock on server receipt. Submit vote and prediction together with one irreversible confirmation. Use user-initiated listening with a completion acknowledgement for each card. This establishes participation, never proof of attention.

## Genre Wars · confirmed

Inherit Taste Duel including timing, predictions, scoring and draws. A fixed genre or genre roulette constrains song selection.

**Proposed eligibility.** Both approve one fixed genre for the match or a common roulette pool before readying. In roulette the server draws one shared genre per round uniformly without replacement, reshuffling on exhaustion and avoiding consecutive repeats when possible. Show it before selection. Exclude genres with fewer than two distinct playable tracks in the test catalog.

- Normalize trusted track tags through a versioned alias list. An exact match on **any** normalized tag qualifies. A track tagged jazz and soul works in either round. Fusion or parent tags do not imply a match unless explicitly mapped.
- Use curated mock tags locally. Missing, conflicting or artist-only evidence is insufficient absent a curated track override. Explain the rejection privately and allow another pick within the original deadline.
- Filter search for convenience and revalidate server-side on lock against the same catalog version. Provider taxonomies vary and may misclassify regional styles. Display the evidence and allow feedback after play. Never let a client invent a tag or change a settled score.

## Set the Scene

**Confirmed.** Present a creative prompt each round. Submit songs that express it and vote for the better fit. Use Taste Duel scoring, including predicting the opponent's suitability vote.

**Proposed.** Use the full two-player Taste Duel sequence, timers, lengths and draw policy. Start with an editorial deck. Each prompt has a stable ID shared by translations, one primary category and a concept ID grouping close paraphrases.

| Category | Example |
|---|---|
| Feelings | A song that sounds like freedom. |
| Color and senses | A song that sounds like the color purple. |
| Places and moments | You're walking through an unfamiliar city at 2 AM. |
| Relationships | A song for someone you wish you'd met sooner. |
| Cinematic stories | The closing scene of a movie about your life. |

Before readying, require at least as many distinct eligible concepts as rounds. These five examples alone cannot support seven rounds. Each round choose uniformly among categories with unused concepts, excluding the previous category if an alternative exists. Then choose uniformly among unused concepts in that category. Remove the concept for the match, including timed-out rounds. Persist the draw through reconnects. Reset on rematch. No player rerolls. This favors variety over equal probability per prompt.

## Two Truths & a Track

**Confirmed.** Each player secretly submits three distinct songs, two genuine favorites and one bluff, marking exactly one fake before locking. Randomize display order. Each independently guesses the opponent's fake. Earn one for a correct guess and one if the opponent guesses incorrectly. Maximum two per player. Use a longer selection window.

**Proposed.** Use two players, 3/5/7 rounds, 150 seconds to select, simultaneous six-card reveal and cumulative win or draw as in Taste Duel. Require distinct canonical recording IDs within each trio. Allow overlap between players. Validate exactly one fake belonging to the trio. Sincerity is social and cannot be verified.

Shuffle each trio independently on the server with all six permutations equally likely. Keep the same order through refreshes. Give each opponent time to hear the three unfamiliar choices. Each locks one guess against the other trio. Reveal both guesses and both fakes only after both locks. No preference ballot or prediction here.

| A correct | B correct | A–B |
|---|---|---|
| Yes | Yes | 1–1 |
| Yes | No | 2–0 |
| No | Yes | 0–2 |
| No | No | 1–1 |

Exactly two points are distributed in a completed bluff round. Random independent guesses each succeed one third of the time. The chance of a tied round is 1/9 + 4/9 = 5/9. A player can always label a favorite fake, so the reveal should invite a story about the choice.

## Incentive audit · no scoring changes

Consider A's vote with all other decisions held fixed. B scores on A's vote alone.

| B predicts A will pick | B points if A votes for A | B points if A votes for B |
|---|---:|---:|
| A | 1 | 1 |
| B | 0 | 2 |

A's own points never depend on A's vote. For expected one-round score margin, self-voting **weakly dominates** voting for the other card. It saves twice the probability that B predicts a vote for B. For own points alone A is indifferent. This does not establish strict dominance across repeated social play where behavior changes future responses.

Predicting self-votes is a best response to habitual self-voters. Both voting for themselves and predicting the other will do likewise is a weak equilibrium yielding 1–1 regardless of music. Both voting for the other and anticipating that yields 2–2, but either can defect to win 2–0. Private locks prevent copying, yet cannot reward honesty. A player protecting a lead can aim for predictable ties. Genre and prompt constraints inherit the same flaw. Hiding ownership fails when each recognizes their own submission. Banning self-votes leaves only one legal choice.

### Recommendations to test separately

1. Keep the agreed game as the baseline. In consented mock playtests compare self-vote frequency, prediction accuracy, draws and whether players felt safe praising the other song. A self-vote alone proves no dishonesty.
2. Try a cooperative discovery variant. Award a shared point for each correct prediction and show appreciation separately. This removes the incentive to deny a rival points but enables coordinated predictable answers and loses the individual winner.
3. If individual competition matters most, test a neutral third-party judging variant with independent listeners awarding taste points. Separate predictions as a social reveal. This changes the two-person experience and increases coordination costs. Do not ship it as the baseline.
4. Test reactions after results first. Earlier reactions may signal a vote. Never award points for reactions, saves or replay counts.
