# The web app

What the code in `apps/web` can't say for itself. Features and folders are described in AGENTS.md.

## Browsers

- **Audio** is blocked until the first click or key press; Howler says when it's allowed. Every
  sound effect loads up front, so the first of each plays on time. A sound that can't load stays
  silent and holds nothing up, and the game's loader waits for sounds only so long. Music is
  streamed, so long tracks start before they're fully downloaded.
- **Storage** can be off (private mode, a policy) or full. Then nothing is kept and reads find
  nothing, so callers fall back to their defaults (`core/storage/storage.ts`).
- **Closing or reloading the tab** during a game shows the browser's own dialog; its text can't be
  set. A guard that refuses the browser's back button leaves the address bar where it was.
- **Downloads:** some browsers start the download only after the current task, so the object URL
  is revoked a moment later, not at once.
- **The clipboard** may refuse, so copying says whether it worked.
- **Injection context:** after an `await` there is none, so the guards inject everything first.

## Loading

- The socket connects when the app starts, not when a page needs it: being connected is being
  online, for the channel and for friends.
- **The loading screen** is plain HTML and CSS in `index.html`, so it shows before any code or
  styles arrive. That's why its colors and font are written out: the tokens come with the styles.
  It stays until the first page is open (`showFirstPageOnceLoaded`), so a server that never answers
  leaves it up, and CSS alone shows a hint after a while. From then on the page's own requests
  (Angular's `whenStable`) and the game get `LONGEST_WAIT_ONCE_OPEN_MS` more, so a slow one can't
  hide a page that's ready. Until it leaves, the page behind it is `inert` and gets no keys. Music
  isn't waited for: it's 10 MB and streams.
- **Notifications** have two priorities (`ToastStore`). A normal one is a toast: an icon, a title
  that says what happened and a text with the details, all required. Errors always get the `alert`
  icon. A high one also shows it in the tab's title and sends a system notification when the player
  isn't looking at the game (`AwayAlert`), until they come back. High is for what can't wait: a
  ranked match found, and the first round of a room's game for the two who play it. An admin's
  message has the priority its sender picked: a normal one waits for the end of a game, in a room
  or ranked of the whole match. A high toast stays until the player is back, and a tab they look at
  quiets their other tabs. Toasts are at the bottom right, during a game too: off the player's own
  cannon in windows from 1024 px, the desktop app's smallest. The browser is asked for permission
  when a player joins the ranked queue or gets ready, never on page load.
- **The stylesheet** arrives after the page in production, so what reads a token at the start waits
  for `stylesLoaded`: the game's loader reads the font from one.
- Lazy routes keep the first download small: the wiki brings the markdown renderer, and the
  replay screen its own code. The router loads both after the first navigation.
- A game starts once Pixi, the boards' font and the sounds have loaded (`GameLoader`). That's
  usually during the loading screen; if not, the ranked queue, a room's Ready and the game itself
  wait for it, so a match's start is well within the countdown.
- Panda can't see recipe variants chosen at runtime, so `panda.config.ts` generates every variant
  of the recipes called that way. Templates can't call `css()`, so styles live in the components'
  `.ts` files.

## Matches and replays

- **The server's clock:** clocks drift apart, so each match measures the offset afresh, keeping
  the fastest answer, which has the least room for the way there and back to differ. Until then
  the last offset stands. Times on this side are `performance.now()`.
- A key event can be timed just before the last frame the game advanced to. Keys held through the
  countdown press at its first frame.
- **Watchers** play the match a grace plus a tick behind: by then the server has every input, so
  nothing rewinds.
- A match's first round starts before the room says it's playing, so players have the match when
  the room shows it. A player who reloads, or opens another tab, finds the match already playing.
- **Replay speed** steps as YouTube's does. The slider runs from -`SPEED_STEPS` to `SPEED_STEPS`:
  speed = 10^(position / `SPEED_STEPS`), 0.1× to 10× with 1× in the middle, where it snaps.
  "Previous" while playing skips the stop just passed, as a video player's back button does.
- **One view per replay:** the replay page wraps the view in `@for (current of [replay]; track
current.file)`, so another replay gets a new view: a view plays the one it started with.
  Another seat is only another side of the same replay, which the view switches to as it plays.
- The versus view shows each player's input lateness while playing, to tune the input grace.
- **The rate graph** is drawn with cubic curves through evenly spaced values, with the slopes of a
  monotone cubic (PCHIP): smooth, but never above a peak or below zero between two samples.
- **Bubble colors**: a player's own colors (`bubbles` in their settings; `own: false` keeps the
  classic ones and the chosen turn) are a heptagon on the OKLCH wheel: seven hues 360/7° apart, each corner at its own
  lightness (`heptagonColors`). One lightness for all seven left two colors the same for red-green
  color blind players; alternating light and dark keeps them apart. A hue the screen can't show at
  that colorfulness keeps its hue and loses colorfulness. The default turn (201°) was the best of a
  search over turns and lightness orders. `closestPair` measures the two colors most alike (OKLab
  distance, for normal sight and simulated deutan and protan sight, Machado 2009) and the picker
  shows them. Every board a player sees uses their colors, opponents' and replays' too.
- **Game sounds** play as the first version of the game played them. A clear follows its shot in
  the same batch of events, which tells whether it bounced off a wall first.
  Every board on screen plays its own: a player hears their opponent too, and a watcher hears
  every board they watch.

## Guests' saved bests

A guest's finished runs stay in the browser and never reach the leaderboards. Older entries are
read as they were saved: entries from before seasons were rows of their own have no `seasonId` and belong
to the first season; sprints from before highscore kept their time as `time` and had no mods; runs from before
survival had no head start.
