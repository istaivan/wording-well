# ROT, foundational words, and optional concurrent wagers

2.27 = 2.20 + (0.01 x 7): foundational two-letter admission; dependable short-word eligibility; four-second batch choice; concurrent tracker; bounded independent stakes; earned growth rewards; corrected hints and measured balance gates. The verified 2.20 tool-only release remains preserved with all five deliverables.

## Triangulation of the complaints

| Complaint / steering | Diagnosis and final behavior |
|---|---|
| Common words must remain valid despite incidental acronym senses | ROT was already admitted, as are RAM, BAT, CAT and similar ordinary spellings. The problem was downstream eligibility, not a missing dictionary entry. Acronym-only entries remain restricted. |
| Dozens of drops without cheerful word results | The old off-theme hold could retain ROT indefinitely while other words reset the global twelve-drop escape. It now waits at most the normal bounded growth patience in headless compatibility mode; the player-facing modes can collect it directly. Existing letter balancing, pairs, hooks, completion aid and rare multi-chance tiles remain. |
| Admit basic two-letter speech particles and other fundamental English words | Thirty-six authored ordinary spellings clear, validated against the unchanged archive: grammatical words, basic verbs, common interjections and AD/AX/OX. Common three/four-letter grammatical forms have explicit regression coverage too. Both generators preserve authored ordinary meanings. |
| Let the player gamble on a longer word, with rewards | A readable short word with an actual open extension can be collected or staked. Complete longer words already on the board take priority over their shorter substrings. A fulfilled stake pays an extra 25% of the longer word term per drop waited, up to 75%, in addition to existing scoring. |
| Fixed pause for Y/N | One batch receives four seconds of real time, while the game clock and falling piece freeze. Y stakes the first candidate, N collects it; per-word buttons and batch buttons allow combinations. Unanswered candidates are collected on timeout. Collect, Ask and Stake preferences avoid repeated mandatory interruptions. |
| Unlimited concurrent wagers with a solid tracker | No artificial count limit. The physical board naturally bounds possibilities. Each stake follows actual tile identities and its own three-drop deadline. Active/history/all views paginate 25 rows; 160 simultaneous real-board wagers are measured. Grown, collected, expired and disrupted results remain in a run-local ledger. |
| Foundational words may clear too easily and consume building material | They participate in the same optional growth choice. Automatic-stake comparisons measure this separately. Small accepted words still provide dependable collection; longer-word incentives and choices remain visible. |

All word rules still require readable, unsealed tiles and an actual admitted word. No single-letter words, automatic fake spellings or clues copied from outside puzzles were added. Existing art, voices, music, opening history, controls outside the decision dialog and all 2.20 format/native grafts remain.

## What word-game practitioners did, and what is our own adaptation

The [official Scrabble guidance](https://www.hasbro.com/common/documents/dad2884b1c4311ddbd0b0800200c9a66/0606acdbbc9d4b55bfd2df956f61a723.pdf) treats twos/threes as useful building blocks, teaches hooks and common beginnings/endings, provides an exchange escape, and allows a mutually chosen dictionary. We use our curated ordinary senses and real extension tests, rather than importing its word list or treating all acronyms as words.

[Grant/Warner's Scrabble NZ guidance](https://scrabble.org.nz/resources/16-tips-to-boost-your-scrabble-game/) combines short-word knowledge, hooks, vowel/consonant balance and flexible leftovers. Our existing twelve-practice supply model remains, and the new choice makes the trade between immediate collection and keeping building material explicit.

[Hasbro's Boggle rules](https://www.hasbro.com/common/documents/dad2885a1c4311ddbd0b0800200c9a66/46AA081019B9F3691055B3F2372EC77E.pdf) credit ordinary dictionary forms and give longer finds larger rewards. We preserve the existing length/letter/resource ladder and add a bounded reward for a deliberately successful extension. Boggle itself has a three-letter minimum; accepting twos here is Doug's requested adaptation, not a claimed Boggle rule.

The [Bananagrams publisher page](https://www.moosetoys.com/au/products/bananagrams) allows swapping unwanted tiles, illustrating an escape from a poor supply. [Explo's designers](https://explowordgame.com/bettering-butts/) describe testing distributions with simulation for fluid play. We retain the checked-completion supply relief and measure complete production runs rather than assuming membership alone fixes the experience.

The earlier [Observer/Azed and 1924 editor research](FAIR_FILL.md) still supplies checking and dictionary-accountability doctrine. The four-second timer, three-drop stake, concurrent ledger and exact bonus are our original design in response to this conversation; none is falsely attributed to a crossword editor. Modern articles/manuals are cited, not imported copyrighted content. New spellings already exist in the public-domain archive; short definitions are authored for this game.

## Rules and edge cases

Only short readable words with an open dictionary-backed extension need a choice. Two- through four-letter candidates share that rule; nonsensical letter strings cannot be wagered. A word's original reading must remain contiguous in the longer spelling, using the actual original tiles. Movement preserving that order keeps the stake; a broken/reversed span or a crossing clear consuming its tiles is recorded as disrupted. Overlapping stakes settle independently and cannot pay again. A late extension never pays an expired stake. At the deadline, the readable original word collects normally; seals can still block a read.

Stake windows count committed drops, not elapsed seconds. The scorer marks an in-progress commit so the third following drop is the actual deadline, while timer-triggered collection does not add a drop. Five-plus-letter words pass the same wager settlement path, even though they normally clear immediately. Foundation pair compaction is derived from actual two-letter hit axes, so two stacked shape-only rows are not misclassified as vertical words. Wall collection and bonuses retain the existing one-fifth wall scoring.

The ledger records the actual bonus after clear/round multipliers and wall rounding, rather than displaying the raw word-term bonus as if it were the paid amount. A tilt that fulfills a wager without waiting a committed drop still earns the ordinary longer-word score; the additional per-drop award is zero. Ended runs close outstanding records without awarding them.

Ask is the player-facing default. Collect and Stake can be selected in the tracker. Headless historical fixtures use bounded growth patience, with the indefinite off-theme hold removed. The dialog is keyboard operable; Tab stays within its controls and Enter/Space activate its buttons. Outside it the established movement/pause/browser-key behavior remains.

## Measured results and acceptance

Four matched seeds, 160-drop caps, compare the verified 2.20 policy/scorer with bounded short-word support and automatic stakes. Baseline: 272 words, mean longest word-free stretch 12.75 drops, worst 18, 3.84 mean letters. New bounded support: 533 words, mean longest stretch 6.5, worst 9, 2.98 mean letters; twos 46.5%, four-plus 28.3%, five-plus 14.3%. Automatic stakes: 533 words, mean longest stretch 6.5, worst 9; twos 41.3%, four-plus 24.2%. All twelve runs reached their caps. These are production headless-bot samples with fixed fixture openings and no real-time hazard clock, not a human study or a guaranteed clear interval. Raw records remain in WAGER_BALANCE.json.

The previous mean-length gate assumed no twos and became obsolete. The replacement requires a four-plus share of at least 20%, retains the five-plus floor of 10%, and refuses a sample in which twos exceed half the clears. The former four-plus calculation incorrectly counted all non-three-letter words; it now sums only lengths at least four. The acronym regression now checks the exact banned spelling: valid US inside USB is no longer mistaken for admission of USB itself.

Core smoke covers foundation admission, ROT despite other clears, N collection, successful/expired/late stakes, movement identity, wall payout, longer-first selection and five-plus settlement. The real muted Electron probe measures Y/N, unchanged clock/piece during the prompt, collection after four seconds, growth bonus, 160 concurrent stakes and ledger pagination. Splash/deck validation checks the new instructions and scrolling at 1024 x 600. The release adds that probe to the extracted-upload gates before portable runtime and the five artifact CRC/version/SHA receipts.
