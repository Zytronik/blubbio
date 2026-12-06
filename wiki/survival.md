# Survival

Survive as long as you can while rows push in faster and faster. Nothing refills the board, and
the pressure only grows. Your time goes on the leaderboard.

## How it plays

- The board starts with {survival.prefillRows} rows, like every mode.
- Rows are pushed in on a timer. As time goes on they come faster, more at once and
  [messier](messiness.md): these are the [levels](glossary.md#level).
- Your clears send no garbage anywhere: you only dig.
- The run ends when you top out, and your time is how long you lasted.

## Head start

One version lets you start further along the curve: at the start, or at {survival/headStart.headStarts}. Your time is
then where on the curve you died, so experienced players can skip the slow first minutes.

## What's saved

Every run that ends by topping out is saved with its replay.

## Game design

The principle is simple: try to survive as long as you can while the game throws more and more
garbage at you. There's no automatic refill, and the board starts rather flat.

There are three vectors of difficulty that can rise: how fast the garbage spawns, how messy it is
and how much of it spawns. We'll have to test all of them, so each one follows its own curve over
time.

As a first template, I tried to predict how player skill evolves. I'm not sure people get better
linearly, and so better at surviving. This one will be tough to balance: new players will
struggle quickly, or experienced players will be bored at the beginning. I'm not sure there's a
way around that trade-off. The head start is one answer. Another idea is **breathing**: rows
coming faster while the board is shallow and slower when it's deep, the same rule for everyone.

The first curve: a row every 8 seconds, ×0.85 every 30 seconds, down to 1 second; 2 rows per push
from 3:00, 3 from 5:00; the messiness clean, then regular (1:00), bad (2:00) and worst (3:00). We
expected newcomers to last about a minute, good players 3 to 4, the best 6 or more.
