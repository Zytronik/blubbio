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
- **Who can play** (`PlayDevice`): no phone, turned or with a keyboard or mouse: a touch screen
  whose shorter side is under 600 px. A computer never counts as small, since Firefox divides the
  screen's size by the zoom. It also needs a keyboard, which no browser reports: a mouse or
  trackpad that comes first (`pointer: fine`) stands for one. On a touch screen only a first real
  key press does, whatever else is connected. Others look around and watch: they join a room without taking a seat.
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
  quiets their other tabs. Toasts look the same on every page. One that
  leaves slides out to the right, and the others glide to their new places (`Toaster`). They are at the bottom right, during a game too: off the player's own
  cannon in windows from 1024 px, the desktop app's smallest. The browser is asked for permission
  when a player joins the ranked queue or gets ready, never on page load.
- **The stylesheet** arrives after the page in production, so what reads a token at the start waits
  for `stylesLoaded`: the game's loader reads the font from one.
- Every page but Welcome, the Start menu and Singleplayer is lazy, which keeps the first download
  under the build's 1 MB limit; those three aren't, so the flights between them never wait. The router loads the
  others in the background after the first navigation. If a page's file is gone (a tab left open
  across a release), the app opens that page with a full load (`recoverFromMissingPage`). It asks the
  site first: without an answer the player stays where they are and gets a toast. The question also
  gives the router time to put the address back, which would cancel a full load started at once. If
  the first page itself can't load, the Start menu opens with the toast. The patch notes
  load only to be shown.
- **The router scrolls:** to the top on a new page, back to where the player was on Back, to the heading
  for `#…`. A navigation that only keeps state in the URL passes `scroll: 'manual'`.
- A game starts once Pixi, the boards' font and the sounds have loaded (`GameLoader`). That's
  usually during the loading screen; if not, the ranked queue, a room's Ready and the game itself
  wait for it, so a match's start is well within the countdown.
- Panda can't see recipe variants chosen at runtime, so `panda.config.ts` generates every variant
  of the recipes called that way. Templates can't call `css()`, so styles live in the components'
  `.ts` files.

## The galaxy look

Pages move to it one at a time. Welcome, the Start menu, Singleplayer with its three modes, the
Multiplayer menu, its Ranked and Rooms pages, a room's lobby, the profile, the notifications, the desktop app's page and the toasts have it; the rest,
matches too, keep the old look.

- **Switching a page over:** `data-galaxy` on its host gives everything inside it the galaxy's
  colors, buttons, fields, tabs and dialogs. `data-paper` inside it is a light card. The values are
  the `_galaxy` and `_paper` ones in the theme, so shared components need no second version. Text
  uses the `galaxy.*` text styles. The old user badge hides on every galaxy page. The page's
  frame is `GALAXY_PAGE_STYLES`. A shared component with a galaxy look has an `InTheGalaxy` story
  showing its states on the dark sky and on a card (`inBothGalaxyLooks`).
- **One sky:** `<app-galaxy-sky>` lives in the app shell, behind the pages. A page only says what it
  shows, with `Galaxy.showWhileOpen`. Because the planets are never rebuilt, going from Welcome to
  the Start menu moves the same planets; the old page fades over it with `animate.leave`. A new view
  is a name in `SkyView` and an entry per record in `core/galaxy/sky-map.ts`: where each body is
  (`BODIES`), where the tiny radar planet is (`STATION_FROM_AFAR`), how the stars move (`BACKDROPS`) and its own orbits (`LAYERS`). The
  compiler lists what's missing. `GalaxyView` adds the views without a sky of their own (`PASSING_VIEWS`: `profile`, `notifications`, `download`). A page loaded up front also joins `BUNDLED_PAGE` in `page-not-loaded.ts`. A planet that isn't there on a view is `gone` in `sky-map.ts`.
- **The logo is the middle of a galaxy** (`<app-home-galaxy>`): on the Start menu its arms spread over the whole page and turn
  once in five minutes; on Welcome its ball is the horizon along the bottom, and logging in flies away from it until it's the middle of the menu (`HOME`). The arms are one picture, `public/images/spiral.svg`, because Firefox
  repaints every shape of an inline drawing on each frame, which cost half the frames. It was generated once (rows of points along widening spirals on 3200 × 3200) and
  can't read tokens, so its colors are copies of `violet.500` (`sky.rim`), `orchid.500`, `yellow.400` and `paper.50`, plus five darker shades of its own: change them there too. Browsers keep it for a week (`vercel.json`), so a new drawing gets a new file name. Names on it wear `overStars`. The Start menu's title is only for screen readers.
- **Zooming in:** a page inside a planet is a flight too. Singleplayer and Multiplayer have
  no planet of their own: they are the clusters of what's inside them (Sprint, Highscore and Survival;
  Ranked and Rooms), on Welcome and in the Start menu. Opening one grows its cluster, while the rest
  flies out past the edges. Back is the same flight in reverse. `Galaxy.pickedMode` and `pickedPlace`
  remember the pick while the app is open. Both menus are `<app-planet-menu>`; a page passes it the
  planets and what goes in the card: `<app-mode-records>`, or `<app-live-counts>` with who is queueing
  and in rooms right now. Survival's page
  (view `survival`) goes on into the black hole: the hole flies to the left, and its rings and bubbles
  (`sceneOf`) burst out of it. Sprint's page (view `sprint`) flies in until its planet fills the corner.
  Highscore's (view `highscore`) flies up to the sun, which carries the time limit.
- **Every planet looks like no other** (`planet.ts`): stripes for Ranked, four small rooms for Rooms (one
  per mode, in that mode's look, with its players as moons: the planet is the rank, big plays, small
  watches; picked, they spread apart and the moons swing round), a ring for
  Configuration, thin steep lines for Sprint, a sun for Highscore, a black hole for Survival.
- **The picked planet lights up on arrival** (`Galaxy.arrived`): its glow, its size and its name's place wait
  until the flight between two pages is over, so nothing changes shape on the way. It then swells
  softly (`--swell`, until `Galaxy.settled`); a planet picked later springs.
  A mouse that moves on the way only counts on arrival (`PlanetNav`), unless a key or a tap picks after it; on the Rooms page
  once it has settled, as its rooms land one after the other. The menu's small rooms float; once hidden behind the Rooms page their float
  starts over (`roomsFloatStartsOver`), so rooms flying back land exactly on them. The flights' times are in `theme/durations.ts`.
- **Waiting for a ranked match away from its page:** `<app-ranked-queue>` is a pill to the left of the player's
  badge, which holds one, so the two always line up and nothing moves between menus. The pill, the bell and the badge are all `pill` high,
  which grows with the browser's text size. The shell holds a second one for the bottom left
  corner: on phones, in games and on pages with the old look. Only one shows at a time. It slides in and out with transitions
  (`_starting`, `animate.leave`), so it can turn around halfway. On phones the page gets room below it, which stays until the
  next page so nothing jumps when the player leaves the queue. Whether a player
  is queued comes from the server (`ranked:queue`, to all of the player's tabs), when it changes and on every connection.
- **On every galaxy page but Welcome and the profile:** the player's badge (`<app-player-badge>`, in the shell) is at the top right
  and `<app-key-hints>` at the bottom right. `<app-planet-nav>` holds the
  planets' links, each name just below what's drawn (`REACH`): mouse, arrow keys and a first tap pick, Enter and a second tap open, and nothing
  opens before the planet has landed. The page passes it the keys after its own back key.
  `PAPER` is the light card's look, `PAPER_CARD` that card in its place, for the picked planet and for the leaderboards of Sprint and Ranked, `CORNER_BUTTON` the round button at the bottom right (go, open a room), and `PLANET_COLORS` sets `--planet`, the
  color that planets, cards, titles and rings read; on `<main>` it is the picked planet's. Every card has the same top; one with more in it grows to the left.
- **One container:** on every galaxy page the header, the content and the footer start and end 60 stage
  units from the stage's edges (`contentEnd` on the right). Tilted cards turn around their top right
  corner, so it stays on that edge.
- **A mode's own page:** `<app-solo-screen>` runs the lobby, the game and the results. The page
  passes its lobby as an `ng-template`. `survival-lobby`, `sprint-lobby` and
  `highscore-lobby` only lay out shared parts: `<app-mode-lobby>` (the title, Enter, Escape, the key hints),
  `<app-play-button>`, `<app-your-best>` and `<app-top-runs>`. Enter starts a run; nothing else does,
  there is no restart key before a game. `soloStandings` and `SoloRecordsService` load what the lobbies, menus and
  leaderboards show. `<app-top-runs>` shows the top ten, and your own run below it when you are further down. While a list loads, ten faint rows (`<app-runs-to-come>`) hold its place and fade out under the real ones. On wide screens its rows shrink
  so all of them fit, and the date only shows where the list is wide enough. Its look (`LOOKS`) is `sinking` on Survival, `podium` on
  Sprint's light card, with medals for the first three, and `planets` on Highscore, where the first three are planets.
- **A place in the first three** is gold, silver or bronze wherever it's written: `[appPlace]` (`core/game/place-color.ts`). On a planet or in its color it takes `[onPlanet]`, a dark back that keeps it readable.
- **An admin** has `<app-admin-badge>`, seen by everyone, in the profile, its preview and the player's own badge.
- **A rating** is always written by `<app-elo>` with its deviation (1512 ±60), without the word Elo. Points won, lost or missing end in it (+18 Elo, 120 Elo to #1).
- **The profile** (`/u/:username`, view `profile`), the notifications and the desktop app's page are the galaxy pages that scroll
  (`<app-pinned-back>`, which also listens for the Back key). The sky is pinned behind them, so their height never moves the stars. Going into a profile, the sky of the page before (`Galaxy.sky`) zooms
  past as one layer, and Back zooms it in again. `WayBack` leads to the page the profile was opened from,
  through replays and other profiles too, so the replay page tells it where it was opened as well. It keeps
  one path for each of the three. A page whose own Back leads here doesn't count as the way back (`leadsTo`), so two of them never lead to each other in a circle. A page
  left while scrolled down fades where it was (`FADING_WHERE_IT_IS` with `leavesWhereItIs`).
- **The notifications** (`/notifications`) are inside a tiny radar planet, `<app-signal-station>`, that is in the sky
  of every galaxy page but Welcome and the profile (`STATION_FROM_AFAR`, a free spot for each view; `STATION_NEAR_THE_WINDOW` on the desktop app's page). The bell flies into it and Back flies
  out again. The sky grows around it by as much as the planet does (`FLOWN_PAST`), so all of it moves as one. On small screens the planet has its own layer, which scrolls away with the title. The bell fades out while they're open and
  keeps its room, so the waiting pill's ✕ never lands under a mouse that just pressed the bell. A notice that came since the last look is on light paper and says New for as
  long as the page is open; the rest are dark rows. Six show at a time; once opened, more stay open until the app is closed.
- **The desktop app's page** (`/download`, view `download`) opens from the satellite, the Desktop app moon in the row at the bottom.
  `<app-download-card>` starts with the visitor's system (`DESKTOP_SYSTEM`); the steps of all three lie on top of each other, so
  picking another changes no heights. Phones and tablets get the page's link to copy instead. Sideways tablets get the three systems too, and
  so does any Linux that isn't Android (`MAYBE_A_COMPUTER`): a laptop with a touch screen looks like a tablet.
- **Into the desktop app's page:** the row stays in the shell, `inert`. The satellite's planet flies out of it to a small spot beside the window
  and never fades; the other moons fly past. On the way home those take no clicks until they have landed, as they start out large and unseen. The window unfolds from behind the planet and stays at its corner all the way, as both fly for as
  long. Their places are in `passing-spots.ts` (`DESKTOP_WINDOW`, `SATELLITE_BESIDE_WINDOW`), and `fromTheRow` turns them into the way from the row.
  `ROW` there repeats the row's sizes from `galaxy-links.ts`; the story `InsideTheDesktopApp` fails when they differ.
- **Back from it** is the same flight, from wherever the window is at that moment (`holdMidway`).
- **From other pages, or opened directly,** the window appears in its place, and on the way to them the page fades: only a page with the row
  (`hasTheRow`) has the flight. On small screens the page draws the planet itself.
- **From it into the notifications or a profile,** the row stays too, pinned like the sky, and the satellite's planet flies off the screen
  (`SATELLITE_DURING`); Back brings it in again. For the notifications it stops just above the screen: with the sky's own zoom it would be so far
  away that it came back long after the window. `Galaxy.satellite` says where the planet is: `home`, `besideWindow` or `pastTheWindow`.
- **What flies and what enters are separate elements.** The other moons fly and fade on one element: Firefox doesn't draw a moon that starts
  outside the window while something inside it is still hidden, so it would pop in at the end. Their entrance (`pop`) is on the link around it, where it can't hold up that fade. The hover
  has its own element too: on the one that flies it would stretch the flight.
- **The profile's picture flies** (`ProfileFlight`). From the preview the picture, name and planets fly to
  their places (`appFliesAs`, `appLandsFrom`; on phones only the picture). On Back the picture flies to the
  badge or name it was opened from (`<app-homeward-picture>`). On a name it fades as it lands, as the name may be
  gone. It stays when the page it was opened on was scrolled, when Back leads to another page (a name in a
  room; the badge is on every page), or when a ranked match was found. The page it returns to shows as a whole
  at once: `Galaxy.returned` caps `--after` through `--longest-wait`. The planets' names on the Start menu keep their own wait, so they never show up before their planets.
- **The profile's data:** `GET /api/profiles/:username` has the picture, banner, date joined and whether it's an
  admin, `/stats` every number, the standing included, and `/games` one mode's games. The rating after a match
  comes from `/stats` by the match's date, so a match played after the stats loaded shows none. Matches in
  rooms only count in the number of games. A solo chapter is of one season; picking another asks
  `/stats/:mode?season=`. Ratings have no seasons, so Ranked offers none.
- **The profile's modes** show one at a time, picked in `<app-mode-tabs>`, Ranked first (or the first mode
  played) and in the first view on a wide screen. Every card is equally high so nothing jumps
  (`<app-ranked-chapter>`, `<app-solo-chapter>`, both in `<app-mode-chapter>`): the global and national place,
  `<app-trend-graph>`, stats and that mode's own games (`<app-chapter-games>`). A solo card has the best run's own
  stats. On the highest rank the bar leads to the best player's rating. A mode the player never played is one
  short panel. The mode's color is only in small parts, never a whole panel.
- **The profile's graph** runs over real time up to today (or the season's end), each value holding until the
  next: the global place in Ranked, or each new personal best of the season. Past places aren't stored:
  `RankedService.placesOverTime` walks every player's rating back through its matches, at 120 moments since the
  player's first rank. Without a rank the graph shows the rating.
- **The Ranked page** (`/multi/ranked`, `<app-ranked-lobby>` in `<app-mode-lobby>`): the 16 ranks climb across
  the page (`<app-rank-climb>`, places in `climb.ts`: a zigzag along a curve, its swings growing with the rank), reached ones in color, the others grey; the line
  ends where the rating is on the way to the next rank. The ranked planet is a horizon along the bottom, still so the page can stand
  on it. Its animations are paused, as moving something this big costs every frame, and its
  class stays the same: a new layer hides it for a moment in Firefox. On its top stands `<app-match-search>`: the
  card button (`CARD_BUTTON`, as on Survival), which leaves
  the queue again while queueing, with the time waited above it and rings going out from it (`signal`), and below it, on a dark pill so they
  read well on the planet, how many are in the queue and playing. A lobby's Enter does
  what its `EnterAction` says; with none, the key hint is gone. A result shows beside the rating until the next
  search. The win rate, BPS and APM (`ranked-stats.ts`) are over all ranked matches; leaderboard rows show the last
  two on wide screens only. The card, its head and its rows are Sprint's (`LEADERBOARD`, `LOOKS.podium`), so both
  leaderboards keep the same spacing. The found match (`<app-vs-screen>`) has the two players' planets around the room's VS
  and only shows while its match is on, so leaving one never brings it back.
- **The Rooms page** (`/multi/rooms`): every open room is a planet and its players are the moons. The
  planet's color and surface say which game the room plays. Its size and the shape of its orbit say
  nothing: they come from the room's id (`room-look.ts`), so a room keeps its look. A moon's planet
  is the player's rank, its Greek letter only shows in the picked room's list of players; a hollow one is a guest or unranked; big moons play, small ones watch.
  Pointing at a room says all of it in words, so there is no legend. A full or playing room is dimmed
  and can't be opened. `placesFor` (`room-places.ts`) packs up to 20 rooms (8 in a small window, so their names stay readable) around the middle without
  touching each other or the title. On the way in, on a wide screen, every room flies out of the small planet of its game mode in the
  Rooms cluster (`SMALL_ROOMS`), so the flight fits any list; its name and moons unfold on arrival (`unfold`). Back to the menu
  is the same flight in reverse, onto the cluster's unpicked look, which only swells after they land. It starts wherever each
  room is at that moment (`holdMidway`), so it never has to wait for a room that still arrives. On phones and to anywhere
  else the page just fades. A room that opens once the flight is over just appears. More make pages, rooms to join first,
  with an arrow on each side that has more: turning flies the rooms off to one side and the next ones
  in from the other. The arrow keys start in
  the middle and go to the closest room in their direction (`nextToward`); at
  the edge, left and right turn the page. The picked room grows and
  pushes the ones around it aside (`placesAround`). On a touch screen the first tap picks and the second joins, as in the menus (`FirstTapPicks`). Below `wide` the rooms are
  a list with every player's rank as its letter on their moon. The listing (`RoomSummary`) carries the ranks; the
  server loads a player's rank once, when they enter a room.
- **A room's lobby** (`/rooms/:id`, `<app-room-lobby>`): the two players' planets with a VS between them,
  their name, place and ready state inside it and the options button like a small moon on its rim.
  The score of the last match is under the VS, the buttons below it, and the watchers' two columns start at
  the edges of the two planets. The host is named above the room's name. The planet of the room's game waits small in the
  bottom left corner under a dark veil (`opacity.haze`); each player sits on
  an orbit around it. Phones leave out both. The V and the S fly in from the two sides and
  hit each other (`clash`). The settings are on a card. A player's moon is the
  planet it is on the Rooms page. The picked room's planet flies to its corner and its players' moons fly
  from their orbit to their seats; leaving is the same flight in reverse, from wherever everything is at that moment (`holdMidway`, as on the Rooms page). It lands where the room rests, not where
  it was while pointed at (`movedTo`), and only then does the real planet take over (its entrance is `landing`, `appear`), so nothing moves at
  the handover; a room that lands under a resting mouse isn't picked until the mouse moves, as in the menus. The Rooms page hands over
  where they were (`RoomFlight`, in units of the stage, so a resized window doesn't matter; a reload keeps the way out in the tab's session storage),
  and everything flies in only once, not again after a match. Taking or leaving a seat, the moon flies between the seat and the watchers, and whoever stays keeps their side; `RoomLobby` measures where everything was before the change (`moonsBefore`). A player who is kicked keeps seeing the room until its page is gone (`RoomPage.shownRoom`). Until the server has let
  you in, the name and planet come from the listing. A room you open yourself
  flies out of the button. Without a spot to fly from (a link, a code, a phone, a player who came
  later) things just appear. A ready player's planet gets a bright ring. Below a name are the player's flag and global place in the room's game
  (`RoomPlayer.places`, loaded with the rank when they enter); the rank is the planet itself and its Greek letter. Words on a planet are dark or light by its rank (`wordsOnRank`).
- **The moons at the bottom** (`<app-galaxy-links>`) live in the shell too, so Wiki, Desktop app
  and Patch notes stay put while the pages change. The Start menu's own moons join after them: Roadmap
  (what's next, beside what's new), Channel, Admin. All are the same size, and each has its own look
  (`<app-menu-moon>`). Only Welcome and the Start menu show it as links (`MOONS_FOR`). The moons take `layerStyle: 'growsSmoothly'`, a turn too little to see: Firefox rounds
  everything that grows without a turn to whole pixels, each part on its own, so the planets shook on hover.
- **Never put another property into a flight's keyframes.** One such property (`pointer-events` once)
  makes the browser run the whole flight on the page's own thread, where it stutters. What can't be
  clicked yet is its own animation, `untouchable`.
- **Only `transform` and `opacity` move** during the flight, so the browser doesn't lay the page out
  again for each frame. Players who ask for less motion get no flight. An endless animation goes on a `div`, never on an `svg`: browsers
  run the latter on the page's own thread, which makes everything else stutter.
- **Each planet floats its own way:** its direction, tilt and time are `--float-to`, `--float-tilt` and
  `--float-time` in `galaxy-sky.ts`, all different so they never move in step.
- **The entrance** is a sequence, not one fade: every part has its own `animationStyle` and its own `after`
  (ms). It waits for the loading screen: nothing in `[data-galaxy]` plays while `app-root` is `inert`.
- **The stage:** sizes come from a drawing of 1520 × 900 (`STAGE` in `theme/screens.ts`; 390 wide in narrow or upright windows).
  `--stage` is one of its units on this screen (upright tablets go by the window's height); `stageX`, `stageY`, `stageW` and `stageH` take
  units. The sky and the page's links read the same places (`sky-map.ts`), so a link stays on its
  planet. Windows lower than 600 px get the narrow layout, which scrolls. Key hints hide on touch
  screens (`_touch`).
- **Nothing jumps:** messages have their place before they show. A field's
  is beside its label, and a refused sign-in is a toast. Parts that fly in or out never add a
  scrollbar (`app-root` clips them).

- **Floating things** (`animationStyle: 'drift'`, `'adrift'`, `'clash'`) also take `layerStyle: 'floating'`. Firefox
  draws anything that only slides on whole pixels, so a slow planet waits and hops. A turn
  too small to see makes it draw in between, and a filter that changes nothing keeps its parts together; the
  filter alone does nothing.
- **Dialogs** (`<app-dialog>`) fade and grow like the profile preview, and show inside an `@if`. The
  `@if` holds the `<app-dialog>` itself, never a component around it: Angular removes that one at once,
  with no fade.
- **An endless animation without `layerStyle: 'floating'` starts at once** (`'sway'`): with a delay, Firefox stops
  drawing the element the moment the delay ends. Its screenshots repaint the page, so they never show
  it; a Firefox profile with the `screenshots` feature does.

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
survival had no head start. Head starts aren't offered any more, so new entries keep `headStart: 0`.
