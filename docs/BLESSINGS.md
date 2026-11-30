# Blessings

This file is not player-facing. The glass says "weigh", "hush", "keepsake", and "keystone". It does not name the crossword-board game, and it does not use that game's premium-square names or colors.

The floor is 15 by 15. One blessing per cell. The builder throws if two kinds share a cell. The pattern is four-fold around the center (7, 7) and is not the published premium-square map. Corners and the middles of the edges are empty.

| Kind | Cells | What it does | Mark |
|---|---|---|---|
| gleam | knight steps of 1 and 2 from center | that letter's value ×2 | · gold edge |
| flare | steps of 2 and 4 | that letter's value ×3 | ✶ hotter gold |
| cinder | the fold of (1, 4) | that letter's value, once more, added | + ember |
| oath | steps of 3 and 5 | the word's score ×2 | ⌒ bone |
| vow | steps of 5 and 6 | the word's score ×3 | ⌂ plum |
| hush | steps of 4 and 1 | that letter scores 0 and still spells | – ink hatch |
| keepsake | (0, 5) (0, 9) and the four-fold | a word of 6 or more pays +1 relic, once per cell per clear | ◇ green |
| rimewell | (4, 8) (8, 4) (6, 10) (10, 6) | during the peel, one extra rime layer on a neighbor | ❄ ice |
| keystone | (7, 7) only | the first scoring word that covers it is ×2 and one wall lock opens. Then the gift is spent. The mark stays. | ▣ gold |

## Combo rules

1. One blessing per cell.
2. When the same letters leave because they spell and because they fill a line, each letter's base value is doubled before a square weighs it. A cell then pays `that base × letter factor`, and cinder adds that base once more. A hush pays 0. A blank is value 0, so gleam, flare, and cinder of a blank stay 0. The sum uses the letters on the cells, not the expanded spelling.
3. Letter weights on different cells add. They do not multiply each other.
4. Word weights on the cells a word covers multiply. Two oaths are ×4. An oath and a vow are ×6. The keystone counts as ×2 only while it is unspent, and only for the first scoring word that covers it.
5. The kernel term `letter sum × length × level` is then multiplied by that word's factor (`ww_scale`). The clear's multi-word term and the full-line term are not multiplied by any one word's factor. The high-row bonus and the peel stay independent. An empty-floor double still doubles the next scoring clear's whole score and the bank yield.
6. Two words that share a cell each receive that cell's weight.
7. A keepsake relic is tomb economy, not score. It is added to the clear's relic count before the empty-floor double.
8. The rimewell's extra peel happens inside the peel, before the word is removed. It counts toward the bite, so it does not inflate overflow.
9. After the keystone is spent it no longer weighs, and it does not free a second wall.

`c/ww_kernel.c` owns the multiply (`ww_scale`). The stamp stays 50. `live/score.js` is the twin.
