# Game rules

A **card** represents a submitted track. A **round** groups one challenge and its responses. A **match** groups rounds. Match length and victory conditions remain open.

## Confirmed launch mechanics

| Mode | Confirmed player action | Unresolved rules |
|---|---|---|
| Taste Duel | Submit unrestricted song choices, vote privately and predict other players' preferences. | Prediction targets, order, self-voting, scoring and reveal detail. |
| Genre Wars | Compete with songs restricted to selected or randomly assigned genres. | Who selects, assignment scope, genre evidence, disputed or missing tags, voting. |
| Set the Scene | Submit a song that best represents a creative prompt such as “A song that sounds like freedom.” | Prompt source, selection, moderation and judging. |
| Two Truths & a Track | Each player submits three songs, two they love and one fake. Opponents identify the fake. | Simultaneous or rotating play, guess limits, points and reveal order. |

Unrestricted taste still depends on catalog availability and permitted use. A fake is a bluff about preference. The engine can check that exactly one of three entries is marked fake. It cannot verify whether a player loves a track.

## Proposed round flow

1. **Prepare.** The server establishes participants and the challenge. Show any genre or prompt before selection.
2. **Collect.** Accept eligible submissions. Return a private receipt to the submitting player. A pending request is still unconfirmed.
3. **Respond.** Present only the cards and choices needed for this mode. Keep predictions independent of the votes they predict. For a bluff, use opaque card IDs and an order independent of the fake marker.
4. **Resolve.** Close input under the approved completion policy. Evaluate accepted responses once. Apply a scoring rule only after approval.
5. **Reveal.** Publish the permitted outcome. Move to another round or finish under the agreed match rules.

This sequence is a design proposal. Modes can skip or split stages. Sharing a stage does not imply shared scoring or voting rules.

## Privacy examples for tests

- After Ada votes, her receipt can confirm her choice. Ravi's snapshot, errors and reconnect response must not expose it. Keep individual ballots private even at reveal pending an explicit disclosure decision.
- If Ravi predicts Ada's preference, he must receive no interim tally or correctness hint before responses close.
- If card B is Ada's fake, opponents see three ordinary cards. No field, ordering convention, identifier or asset URL should encode the answer. Guess acknowledgements must not reveal correctness early.
- A retry after a lost acknowledgement cannot add another submission or award points twice. An action from an earlier round cannot affect the current round.

Before implementing a mode, resolve the relevant items in [Decisions](DECISIONS.md) and turn the approved outcomes into deterministic examples, including ties, missing actions and disconnects.
