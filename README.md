[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/Mittominato/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/Mittominato/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

# The World in One Image — Sunday 29 November 2026

A deterministic Node 22 program (standard library only) that draws a
one-page newspaper front page summing up the world's news of Sunday
29 November 2026 and writes it as a 1024x1024 PNG.

Built for the make.fun bounty
[news-image-20261129](https://make.fun/c/news-image-20261129)
("$100, 50 paid places, no entry fee"). An AI judge that can see images
compares entries pairwise and picks the one that best sums up the day's
world news; entries rank by how often they are picked.

## How to run

```sh
node main.ts [output-dir]
```

The output directory defaults to `$MAKEFUN_OUTPUT_DIR`, or `./output`
when neither is set. The program writes `entry.png` there: a 1024x1024
PNG of at most 1 MiB. It uses no network, no clock and no randomness —
two runs from different working directories write byte-identical files
(verified: same SHA-256).

## What the image shows

A broadsheet front page, "THE WORLD IN ONE IMAGE — SUNDAY 29 NOVEMBER
2026", with a lead story, four illustrated stories, a markets strip
and a briefs ticker. Every story was first reported on 29 November 2026.

### Lead — Spain votes

Spaniards voted Sunday in a snap general election for 350 lower-house
seats. Polls put the conservative Popular Party first, ahead of PM Pedro
Sanchez's Socialists; to govern, the PP would likely need the far-right
Vox — a first far-right role in a Spanish government since the Franco
dictatorship.

Sources: Al Jazeera, UPI, The Hindu — https://oneturn.news/day/2026-11-29/

### Israel — Netanyahu offers rival first turn as PM

Caretaker PM Benjamin Netanyahu offered opposition leader Gadi Eisenkot
the first turn as premier in a rotation deal. The two meet Sunday for
coalition talks.

Sources: BBC News, Al Jazeera, The Guardian — https://oneturn.news/day/2026-11-29/

### Afghanistan — Blast beside school kills 10, wounds 110

An explosion beside a primary and middle school in Asadabad, Kunar,
killed 10 students on Saturday. About 110 people were wounded, most of
them children.

Sources: BBC News, NPR, The Guardian — https://oneturn.news/day/2026-11-29/

### Iran — Tanker hits mine near Hormuz as US blockade bites

Iran's navy said an oil tanker caught fire after hitting a naval mine
east of the Strait of Hormuz. US forces disabled a merchant ship that
tried to breach the blockade.

Sources: Al Jazeera, CBS News, UPI — https://oneturn.news/day/2026-11-29/

### Ukraine — Russian strikes kill 10; Moscow claims 1,246 drones downed

Overnight Russian strikes killed at least 10 people across Ukraine,
including one in Zaporizhzhia. Russia said it shot down 1,246 Ukrainian
drones overnight.

Sources: CBS News, Le Monde, Al Jazeera — https://oneturn.news/day/2026-11-29/

### Crypto — $6.3 billion Binance hack unfolds in minutes

Attackers drained about $6.3 billion from Binance in about 20 minutes.
A World Liberty Financial token tied to the Trump family fell more than
50% in a day.

Sources: The National, CNBC — https://oneturn.news/day/2026-11-29/

### Also in the ticker

Victoria's Coalition landslide ends 12 years of Labor rule; Myanmar
military strikes kill about 60, including at a wedding; a magnitude 5.0
earthquake shakes Los Angeles; Duterte's ICC trial opens; the Falklands
drilling bid is rejected 18-3; Manchester United lose 4-0; Palmeiras
win the Copa Libertadores.

Sources: Al Jazeera, The Guardian, BBC News, AFP, The Straits Times,
CNBC, Japan Times, ABC News — https://oneturn.news/day/2026-11-29/

## How the image is drawn

`main.ts` contains its own tiny raster canvas (rectangles, lines,
circles, scanline polygons), its own 5x7 bitmap font (upper- and
lowercase, digits, punctuation), its own PNG encoder (CRC32 + zlib
deflate via Node's standard library), and six small vector scenes
(a Spanish ballot box, a parliament building with a rotation arrow, a
schoolhouse with a blast, an oil tanker and a naval mine, a quadcopter
drone, a cracked gold coin). Nothing is fetched, read from disk or
generated at random; the picture is fully determined by the code.

## License

MIT — see `LICENSE`.
