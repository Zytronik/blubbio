# Changelog

## [1.42.1](https://github.com/Zytronik/blubbio/compare/v1.42.0...v1.42.1) (2027-01-02)


### Performance

* **game:** work out shots and loose bubbles almost three times faster ([#345](https://github.com/Zytronik/blubbio/issues/345)) ([d5f770f](https://github.com/Zytronik/blubbio/commit/d5f770ff2984a4e4ef5cbd9442636b3a704436e3))

## [1.42.0](https://github.com/Zytronik/blubbio/compare/v1.41.1...v1.42.0) (2026-12-25)


### Features

* **web:** Escape in the desktop app's main menu asks whether you want to exit ([#332](https://github.com/Zytronik/blubbio/issues/332)) ([3dedd36](https://github.com/Zytronik/blubbio/commit/3dedd36b4304b09b955f2573605258f434b770b3))

## [1.41.1](https://github.com/Zytronik/blubbio/compare/v1.41.0...v1.41.1) (2026-12-24)


### Bug Fixes

* **desktop:** minimize, maximize and close buttons when the game is in a window on Windows and Linux ([#330](https://github.com/Zytronik/blubbio/issues/330)) ([246c2ad](https://github.com/Zytronik/blubbio/commit/246c2ad31d57e2e5ac04bd983b9a8d97d595e24f))

## [1.41.0](https://github.com/Zytronik/blubbio/compare/v1.40.2...v1.41.0) (2026-12-24)


### Features

* **web:** see each player's name below their board while playing ([#324](https://github.com/Zytronik/blubbio/issues/324)) ([e16ee90](https://github.com/Zytronik/blubbio/commit/e16ee901c63f5cfe1af4bcd355e44f1fa050e2ff))


### Bug Fixes

* **desktop:** no title bar or menu above the game on Windows and Linux ([#326](https://github.com/Zytronik/blubbio/issues/326)) ([07820c1](https://github.com/Zytronik/blubbio/commit/07820c1c5e10db983610fa8909cb99e8b96b9d1f))
* **web:** the Linux app no longer shows a passkey button that does nothing ([#328](https://github.com/Zytronik/blubbio/issues/328)) ([20cab21](https://github.com/Zytronik/blubbio/commit/20cab21c218c737c01530566df3c8daf6b696016))
* **web:** the Windows app no longer asks for a passkey before you choose to use one ([#327](https://github.com/Zytronik/blubbio/issues/327)) ([bcedc79](https://github.com/Zytronik/blubbio/commit/bcedc790248036fed7c8a0fda685cc8a29295ffb))

## [1.40.2](https://github.com/Zytronik/blubbio/compare/v1.40.1...v1.40.2) (2026-12-24)


### Bug Fixes

* **api:** send security headers on every response ([#318](https://github.com/Zytronik/blubbio/issues/318)) ([f273644](https://github.com/Zytronik/blubbio/commit/f273644805a05ec137029bf96604e4e2a0f9f77a))
* the notifications page only keeps friend requests and their answers ([#322](https://github.com/Zytronik/blubbio/issues/322)) ([3e00ce7](https://github.com/Zytronik/blubbio/commit/3e00ce7d89387cc59bb83d2a851873d73d238ba0))

## [1.40.1](https://github.com/Zytronik/blubbio/compare/v1.40.0...v1.40.1) (2026-12-23)


### Bug Fixes

* **api:** nobody can keep guessing passwords, a network has to wait after 10 failed logins ([#314](https://github.com/Zytronik/blubbio/issues/314)) ([fc049c1](https://github.com/Zytronik/blubbio/commit/fc049c166b78bef7acf6eece884a8141ff96f94e))
* **web:** hovering an empty spot no longer shows the page's title ([#316](https://github.com/Zytronik/blubbio/issues/316)) ([3e89325](https://github.com/Zytronik/blubbio/commit/3e89325e512c3aabff9e205f07f99519ed6b5227))

## [1.40.0](https://github.com/Zytronik/blubbio/compare/v1.39.0...v1.40.0) (2026-12-23)


### Features

* **desktop:** show on Discord what you're playing, with a link to join your room ([#312](https://github.com/Zytronik/blubbio/issues/312)) ([b6d4d80](https://github.com/Zytronik/blubbio/commit/b6d4d800d33a3e44168bc36bc12993bc328b78c2))
* hear about friend requests, accepted requests and becoming a room's host right away ([#307](https://github.com/Zytronik/blubbio/issues/307)) ([3a4e9ce](https://github.com/Zytronik/blubbio/commit/3a4e9ceebd6d02209d500a3a448700e53d660094))
* messages from the blubb.io team, in the game and in your notifications ([9d11639](https://github.com/Zytronik/blubbio/commit/9d1163947a6b5b5198b7a19c094edf6c58bb8ad7))
* see all your notifications in one place, with a count of the new ones ([9d11639](https://github.com/Zytronik/blubbio/commit/9d1163947a6b5b5198b7a19c094edf6c58bb8ad7))
* **web:** a found ranked match or a starting game calls you back from another tab ([9d11639](https://github.com/Zytronik/blubbio/commit/9d1163947a6b5b5198b7a19c094edf6c58bb8ad7))
* **web:** clearer toasts at the bottom right, with an icon and a title ([9d11639](https://github.com/Zytronik/blubbio/commit/9d1163947a6b5b5198b7a19c094edf6c58bb8ad7))

## [1.39.0](https://github.com/Zytronik/blubbio/compare/v1.38.0...v1.39.0) (2026-12-23)


### Features

* **desktop:** full screen, an exit button, and passkey sign-in on macOS ([#304](https://github.com/Zytronik/blubbio/issues/304)) ([c973a03](https://github.com/Zytronik/blubbio/commit/c973a038320160db7c015ba35add714c407e3d6d))
* **web:** a loading screen that gets the game ready before the first page shows ([#305](https://github.com/Zytronik/blubbio/issues/305)) ([761537b](https://github.com/Zytronik/blubbio/commit/761537b795e101c458597b55900cdf64ffb813c3))

## [1.38.0](https://github.com/Zytronik/blubbio/compare/v1.37.0...v1.38.0) (2026-12-22)


### Features

* **desktop:** play blubb.io in its own window on macOS, Windows and Linux ([#302](https://github.com/Zytronik/blubbio/issues/302)) ([b7d9d6e](https://github.com/Zytronik/blubbio/commit/b7d9d6e056fa0930abf1579440e214907a41d943))
* **web:** download the desktop app from the start menu ([#303](https://github.com/Zytronik/blubbio/issues/303)) ([07c7e68](https://github.com/Zytronik/blubbio/commit/07c7e685084a34e25d01d7ab88a9532346b905e9))


### Bug Fixes

* **api:** ranked never queues a player who made a room or went offline meanwhile ([#298](https://github.com/Zytronik/blubbio/issues/298)) ([c01fb86](https://github.com/Zytronik/blubbio/commit/c01fb86556ca9696934224471b7cbd59150b9deb))
* close the races and silent failures an audit of the codebase found ([#301](https://github.com/Zytronik/blubbio/issues/301)) ([ba3478c](https://github.com/Zytronik/blubbio/commit/ba3478cdf18b67cc321bac1265c547855ce97007))

## [1.37.0](https://github.com/Zytronik/blubbio/compare/v1.36.0...v1.37.0) (2026-12-15)


### Features

* sign in with a passkey ([#293](https://github.com/Zytronik/blubbio/issues/293)) ([f913a07](https://github.com/Zytronik/blubbio/commit/f913a07a7999e9199d30d90aa896c2825206feb4))

## [1.36.0](https://github.com/Zytronik/blubbio/compare/v1.35.0...v1.36.0) (2026-12-11)


### Features

* leaderboards stay in one Alpha Stage season while the settings are tuned ([#289](https://github.com/Zytronik/blubbio/issues/289)) ([8f0f677](https://github.com/Zytronik/blubbio/commit/8f0f67746fa389856f8e86f1584d2d5959b9ffb0))

## [1.35.0](https://github.com/Zytronik/blubbio/compare/v1.34.0...v1.35.0) (2026-12-11)


### Features

* admin devtools show the games you watch or play, live, and let you change them ([#287](https://github.com/Zytronik/blubbio/issues/287)) ([89edad9](https://github.com/Zytronik/blubbio/commit/89edad9d8fc8a4e1ead10519687921acd6ea3b88))
* **api:** six more MCP tools for seasons, players, activity, requests, ranked matches and news ([#284](https://github.com/Zytronik/blubbio/issues/284)) ([a7bd807](https://github.com/Zytronik/blubbio/commit/a7bd807085a15096829312f9006985ffb3dcf575))


### Bug Fixes

* ranked matchmaking survives a failed match, and three smaller bugs ([#286](https://github.com/Zytronik/blubbio/issues/286)) ([f774394](https://github.com/Zytronik/blubbio/commit/f77439445b80932eb65747742d9c970829679676))

## [1.34.0](https://github.com/Zytronik/blubbio/compare/v1.33.0...v1.34.0) (2026-12-10)


### Features

* a roadmap page where you suggest features and vote for them ([#281](https://github.com/Zytronik/blubbio/issues/281)) ([fcb4f09](https://github.com/Zytronik/blubbio/commit/fcb4f09d2dc73e3df6e122f63641714a68ad3979))

## [1.33.0](https://github.com/Zytronik/blubbio/compare/v1.32.0...v1.33.0) (2026-12-10)


### Features

* **web:** pick your own bubble colors ([#279](https://github.com/Zytronik/blubbio/issues/279)) ([7545a91](https://github.com/Zytronik/blubbio/commit/7545a91d894caa71400c31cd0d927ee0564db6aa))

## [1.32.0](https://github.com/Zytronik/blubbio/compare/v1.31.0...v1.32.0) (2026-12-08)


### Features

* **web:** bigger time and points in highscore matches ([#277](https://github.com/Zytronik/blubbio/issues/277)) ([aad6d36](https://github.com/Zytronik/blubbio/commit/aad6d36caf30d9b8ef75e9b0514459dba51a2e36))

## [1.31.0](https://github.com/Zytronik/blubbio/compare/v1.30.1...v1.31.0) (2026-12-08)


### Features

* **visuals:** show the current level under the combo on every board ([#273](https://github.com/Zytronik/blubbio/issues/273)) ([95638e2](https://github.com/Zytronik/blubbio/commit/95638e21c831e2c06e295c6457ce93b0e487f384))
* **web:** bigger time and points in highscore ([#274](https://github.com/Zytronik/blubbio/issues/274)) ([944faf6](https://github.com/Zytronik/blubbio/commit/944faf6e1c9611f9296b89ce728f7771631913be))
* **web:** count down the seconds to the next round ([#275](https://github.com/Zytronik/blubbio/issues/275)) ([38c540c](https://github.com/Zytronik/blubbio/commit/38c540c0aa5ad92c29b2b1339de26b389e0d3fe9))
* **web:** hear your opponent's board, and every board you watch ([#272](https://github.com/Zytronik/blubbio/issues/272)) ([a064102](https://github.com/Zytronik/blubbio/commit/a0641028597f7fecada090a808702778199e4a98))


### Refactoring

* lint rules for five repeated patterns ([#271](https://github.com/Zytronik/blubbio/issues/271)) ([5fee04b](https://github.com/Zytronik/blubbio/commit/5fee04bc3b66d4635118597ced6e96d090904e12))

## [1.30.1](https://github.com/Zytronik/blubbio/compare/v1.30.0...v1.30.1) (2026-12-08)


### Bug Fixes

* **shared:** show the current version again ([#267](https://github.com/Zytronik/blubbio/issues/267)) ([d895e29](https://github.com/Zytronik/blubbio/commit/d895e29dda4d817cbbf7af126426b87223315c68))
* **web:** clear sounds play when the shot bubble lands ([#270](https://github.com/Zytronik/blubbio/issues/270)) ([0a89809](https://github.com/Zytronik/blubbio/commit/0a89809cf3bb64590815f32b144be1a563681f6f))


### Refactoring

* one settings line per mode, no variants ([#269](https://github.com/Zytronik/blubbio/issues/269)) ([642326a](https://github.com/Zytronik/blubbio/commit/642326a41cf3f61b0e897b871c0dfddd34e16cfd))

## [1.30.0](https://github.com/Zytronik/blubbio/compare/v1.29.0...v1.30.0) (2026-12-08)


### Features

* **api:** add a read-only MCP server for game questions ([#266](https://github.com/Zytronik/blubbio/issues/266)) ([3131174](https://github.com/Zytronik/blubbio/commit/31311743eafdd9748ba13f742587de251e8a41d6))


### Bug Fixes

* parse player inputs and replay file settings instead of casting them ([#263](https://github.com/Zytronik/blubbio/issues/263)) ([e8f669f](https://github.com/Zytronik/blubbio/commit/e8f669f878135846527cc9ab2871a7e871c75149))

## [1.29.0](https://github.com/Zytronik/blubbio/compare/v1.28.0...v1.29.0) (2026-12-08)


### Features

* show combos, correct ranked stats and protect settings saves ([#261](https://github.com/Zytronik/blubbio/issues/261)) ([4fdcf0e](https://github.com/Zytronik/blubbio/commit/4fdcf0efcbd9253beebf5bbcfec1d0cf4e73d2c9))

## [1.28.0](https://github.com/Zytronik/blubbio/compare/v1.27.0...v1.28.0) (2026-12-07)


### Features

* **visuals:** show a player's combo beside their board ([#259](https://github.com/Zytronik/blubbio/issues/259)) ([7c4e9aa](https://github.com/Zytronik/blubbio/commit/7c4e9aacf90b42d5c11a3addbbf0712586e2c946))


### Bug Fixes

* result screen stats for ranked rounds and clears ([#258](https://github.com/Zytronik/blubbio/issues/258)) ([9d7d540](https://github.com/Zytronik/blubbio/commit/9d7d540f76f895569736165c003e6277155c2540))


### Refactoring

* settings editor fixes from the quality review ([#257](https://github.com/Zytronik/blubbio/issues/257)) ([a4dc249](https://github.com/Zytronik/blubbio/commit/a4dc2493b2a1a96bb6d537635beccadda45d3491))

## [1.27.0](https://github.com/Zytronik/blubbio/compare/v1.26.0...v1.27.0) (2026-12-07)


### Features

* a level's attack multiplier, so ranked matches can escalate ([#255](https://github.com/Zytronik/blubbio/issues/255)) ([0a7dc74](https://github.com/Zytronik/blubbio/commit/0a7dc7441d29b9427001e3eb61413bf18cbef725))
* **game:** attack table by clear size, with burning rows and the attack's messiness ([#227](https://github.com/Zytronik/blubbio/issues/227)) ([b9b6652](https://github.com/Zytronik/blubbio/commit/b9b6652eb11f83bcc49f78bf43fe2e2cae7cef9b))
* the channel shows when an offline friend was last online ([#240](https://github.com/Zytronik/blubbio/issues/240)) ([a6f732e](https://github.com/Zytronik/blubbio/commit/a6f732e72ca123f1a57ce7fa1f371c2c985370ab))
* **visuals:** a shot bubble flies to its spot with a trail behind it ([#249](https://github.com/Zytronik/blubbio/issues/249)) ([de0634c](https://github.com/Zytronik/blubbio/commit/de0634c8d2c27da0bc5375e8c4000333a0bf4e71))
* **visuals:** a shot flashes along its path to where the bubble lands ([#246](https://github.com/Zytronik/blubbio/issues/246)) ([a7eaf91](https://github.com/Zytronik/blubbio/commit/a7eaf913c0520b474559e9d1300db5805ad7dd5e))
* **web:** a player's picture opens their profile and preview, like their name ([#243](https://github.com/Zytronik/blubbio/issues/243)) ([cfc3eea](https://github.com/Zytronik/blubbio/commit/cfc3eea0d936bfeb782dcdb775578e587e5b7d9e))
* **web:** admins find and watch running ranked matches ([#241](https://github.com/Zytronik/blubbio/issues/241)) ([c02e83d](https://github.com/Zytronik/blubbio/commit/c02e83d8d2a2f3e56b7ea1bf9aa00c6c25ea1e9e))
* **web:** every control shows when it's busy or off ([#254](https://github.com/Zytronik/blubbio/issues/254)) ([aee9b2b](https://github.com/Zytronik/blubbio/commit/aee9b2b7e449c4c24adec198f877947f57ba70d4))
* **web:** friends who came online during a game are announced after it ([#239](https://github.com/Zytronik/blubbio/issues/239)) ([7d416b7](https://github.com/Zytronik/blubbio/commit/7d416b744d055b40ba540cf2d77c2acb77a774bb))


### Bug Fixes

* **visuals:** Topped out, the countdown and KO show over the board again ([#256](https://github.com/Zytronik/blubbio/issues/256)) ([4f4920a](https://github.com/Zytronik/blubbio/commit/4f4920a7cd7092f2ded8f2fcc53f16cd85ab7750))
* **web:** a link is only as wide as its text ([#248](https://github.com/Zytronik/blubbio/issues/248)) ([1b8e47b](https://github.com/Zytronik/blubbio/commit/1b8e47b367fdc4d8fb5629c77d8249c4ab5069d6))
* **web:** channel rows put their line under the name again ([#245](https://github.com/Zytronik/blubbio/issues/245)) ([759d0aa](https://github.com/Zytronik/blubbio/commit/759d0aa1976da00593f2c57bad53c26d5a69876a))
* **web:** every button plays the hover and click sounds ([#244](https://github.com/Zytronik/blubbio/issues/244)) ([f3af847](https://github.com/Zytronik/blubbio/commit/f3af847ad8b1addfc34d67fe8336e73cc587aee2))
* **web:** player names, pictures and every other control play the hover and click sounds ([#247](https://github.com/Zytronik/blubbio/issues/247)) ([fa49947](https://github.com/Zytronik/blubbio/commit/fa49947b40a7b955469a50565703a6a91806a84c))
* **web:** replays show the whole board from the start ([#238](https://github.com/Zytronik/blubbio/issues/238)) ([3b9d11a](https://github.com/Zytronik/blubbio/commit/3b9d11a64205611b29719a19b910ade4b7acdbb8))
* **web:** the restart key plays again from a solo run's results ([#242](https://github.com/Zytronik/blubbio/issues/242)) ([8730263](https://github.com/Zytronik/blubbio/commit/873026346ab339758d35cf73a3b1da6c366b7fd8))


### Refactoring

* **api:** no comments ([#229](https://github.com/Zytronik/blubbio/issues/229)) ([02d3aa3](https://github.com/Zytronik/blubbio/commit/02d3aa3fcb59f924545eabefdecc481b9bd30e99))
* fix the findings of the second code quality review ([#250](https://github.com/Zytronik/blubbio/issues/250)) ([1655418](https://github.com/Zytronik/blubbio/commit/1655418d6f1d666c111d9817c531112f9630292b))
* fix the findings of the third code quality review ([#252](https://github.com/Zytronik/blubbio/issues/252)) ([2c99443](https://github.com/Zytronik/blubbio/commit/2c994435836a4766ab49622a844128ab71d3e57f))
* no comments in the game and shared packages ([#226](https://github.com/Zytronik/blubbio/issues/226)) ([03394e1](https://github.com/Zytronik/blubbio/commit/03394e1e1bff6d161da50b1ca448a3af7c8faf7b))
* **visuals:** no comments ([#228](https://github.com/Zytronik/blubbio/issues/228)) ([8923a63](https://github.com/Zytronik/blubbio/commit/8923a63aaba25ec0c7ca1aa0dc2c78eaedbcbf13))
* **web:** no comments ([#230](https://github.com/Zytronik/blubbio/issues/230)) ([ce7ca6b](https://github.com/Zytronik/blubbio/commit/ce7ca6bd509c7c54bf05c157667dd304ad350e3d))

## [1.26.0](https://github.com/Zytronik/blubbio/compare/v1.25.0...v1.26.0) (2026-12-07)


### Features

* **web:** menus say what each screen is for ([#223](https://github.com/Zytronik/blubbio/issues/223)) ([70bbcec](https://github.com/Zytronik/blubbio/commit/70bbcec0076e70dc60bb477ed6d48e77a572ec61))
* **web:** pages use more of a wide screen ([#221](https://github.com/Zytronik/blubbio/issues/221)) ([bae700d](https://github.com/Zytronik/blubbio/commit/bae700d199c29936f0d0c0d59a981747e277deb3))


### Bug Fixes

* **web:** a toast's dismiss button in the toast's own color ([#224](https://github.com/Zytronik/blubbio/issues/224)) ([d8c21d7](https://github.com/Zytronik/blubbio/commit/d8c21d78d17b5298892803b5bd1f416cfbc35080))


### Refactoring

* settings parsed once, one form, one solo screen ([#220](https://github.com/Zytronik/blubbio/issues/220)) ([3d2bd95](https://github.com/Zytronik/blubbio/commit/3d2bd95cf3be54abe54fa85d062d9a19e85a011a))

## [1.25.0](https://github.com/Zytronik/blubbio/compare/v1.24.0...v1.25.0) (2026-12-06)


### Features

* **web:** global settings tab, and rooms that pick their mode and settings ([#217](https://github.com/Zytronik/blubbio/issues/217)) ([49836dd](https://github.com/Zytronik/blubbio/commit/49836dd902913f52e6be84e4b793d36f2936bf49))

## [1.24.0](https://github.com/Zytronik/blubbio/compare/v1.23.1...v1.24.0) (2026-12-06)


### Features

* **web:** a wiki of the game's modes, mechanics and terms ([#213](https://github.com/Zytronik/blubbio/issues/213)) ([517235c](https://github.com/Zytronik/blubbio/commit/517235c114be6ba154532ec0d8bda82340cb130e))

## [1.23.1](https://github.com/Zytronik/blubbio/compare/v1.23.0...v1.23.1) (2026-12-06)


### Bug Fixes

* **web:** spaced profile game columns, no line under replay sliders ([#216](https://github.com/Zytronik/blubbio/issues/216)) ([4bd407c](https://github.com/Zytronik/blubbio/commit/4bd407c78f56ba3d5771114865b9dae71b1e8573))


### Refactoring

* our own lint rules, and folders and Storybook as pages, features and UI ([#206](https://github.com/Zytronik/blubbio/issues/206)) ([745c821](https://github.com/Zytronik/blubbio/commit/745c82167fe793f4c34a0880a36eb286586de769))
* series rules, parsing and shared helpers from the code review ([#208](https://github.com/Zytronik/blubbio/issues/208)) ([62c6f5e](https://github.com/Zytronik/blubbio/commit/62c6f5e855c829a4a30ded8b3f38b2b9c2b6e063))
* **web:** one component for each job ([#215](https://github.com/Zytronik/blubbio/issues/215)) ([58ba362](https://github.com/Zytronik/blubbio/commit/58ba362a0c6e4e93c600fa1817d00a3337ad51d9))

## [1.23.0](https://github.com/Zytronik/blubbio/compare/v1.22.0...v1.23.0) (2026-12-06)


### Features

* ranked is back ([#205](https://github.com/Zytronik/blubbio/issues/205)) ([e6a1ca3](https://github.com/Zytronik/blubbio/commit/e6a1ca3dac207e8f3fbb599a3f33bf1b03c489be))


### Refactoring

* clean-up run after channel, modes and settings ([#203](https://github.com/Zytronik/blubbio/issues/203)) ([0ea87ac](https://github.com/Zytronik/blubbio/commit/0ea87ac7f26e598008e12b5da9f910581a15e34d))

## [1.22.0](https://github.com/Zytronik/blubbio/compare/v1.21.0...v1.22.0) (2026-12-05)


### Features

* **game:** admins set how long the aim line is, per game mode ([#201](https://github.com/Zytronik/blubbio/issues/201)) ([427c32d](https://github.com/Zytronik/blubbio/commit/427c32d444318a96a81394a846784ac6b245d715))

## [1.21.0](https://github.com/Zytronik/blubbio/compare/v1.20.1...v1.21.0) (2026-12-05)


### Features

* **visuals:** the aim guide shows half the shot's path, fading out ([#198](https://github.com/Zytronik/blubbio/issues/198)) ([b06030c](https://github.com/Zytronik/blubbio/commit/b06030c3f06199cf371a4855cc178fe8ee6e319f))

## [1.20.1](https://github.com/Zytronik/blubbio/compare/v1.20.0...v1.20.1) (2026-12-05)


### Bug Fixes

* **web:** games show a loading screen and start once everything has loaded ([#196](https://github.com/Zytronik/blubbio/issues/196)) ([81aa0b1](https://github.com/Zytronik/blubbio/commit/81aa0b1f518d8a80f455a53d8c6d76e7b9072291))

## [1.20.0](https://github.com/Zytronik/blubbio/compare/v1.19.1...v1.20.0) (2026-12-05)


### Features

* the channel is back, with friends you can watch or join ([#194](https://github.com/Zytronik/blubbio/issues/194)) ([458386a](https://github.com/Zytronik/blubbio/commit/458386a8883d853929ecd8fa741f355d9e45b8e0))

## [1.19.1](https://github.com/Zytronik/blubbio/compare/v1.19.0...v1.19.1) (2026-12-05)


### Bug Fixes

* **shared:** replays from before burning bubbles play again ([#192](https://github.com/Zytronik/blubbio/issues/192)) ([1c43359](https://github.com/Zytronik/blubbio/commit/1c43359181decc5032dcefe0656f7b932d4b0f72))

## [1.19.0](https://github.com/Zytronik/blubbio/compare/v1.18.0...v1.19.0) (2026-12-05)


### Features

* the rainbow meter in versus ([#190](https://github.com/Zytronik/blubbio/issues/190)) ([4b2eaf4](https://github.com/Zytronik/blubbio/commit/4b2eaf4f944a94aac09e34e9e7f21b37e172f13f))

## [1.18.0](https://github.com/Zytronik/blubbio/compare/v1.17.0...v1.18.0) (2026-12-05)


### Features

* burning bubbles in versus ([#188](https://github.com/Zytronik/blubbio/issues/188)) ([56eb282](https://github.com/Zytronik/blubbio/commit/56eb2822f1d795ab554b80c2ff1db2562d077ab3))


### Bug Fixes

* **visuals:** bubbles in the old colors, round, with the old rim, shine and shade ([#187](https://github.com/Zytronik/blubbio/issues/187)) ([68918e9](https://github.com/Zytronik/blubbio/commit/68918e935b782fdc3127e566164ab6203ae4e6eb))

## [1.17.0](https://github.com/Zytronik/blubbio/compare/v1.16.0...v1.17.0) (2026-12-05)


### Features

* survival mode, two prototypes to compare ([#184](https://github.com/Zytronik/blubbio/issues/184)) ([05f29e2](https://github.com/Zytronik/blubbio/commit/05f29e263d6f4da1d24378807232d21689890e25))
* **web:** generate a mode's levels from curves ([#185](https://github.com/Zytronik/blubbio/issues/185)) ([b72d85d](https://github.com/Zytronik/blubbio/commit/b72d85db441fef0ec744c3dc8cad6123aa48d771))

## [1.16.0](https://github.com/Zytronik/blubbio/compare/v1.15.0...v1.16.0) (2026-12-05)


### Features

* highscore mode, five prototypes to compare ([#182](https://github.com/Zytronik/blubbio/issues/182)) ([b7461b2](https://github.com/Zytronik/blubbio/commit/b7461b27d8968e80a852d2b261d7dffa0180312f))

## [1.15.0](https://github.com/Zytronik/blubbio/compare/v1.14.0...v1.15.0) (2026-12-05)


### Features

* **game:** levels, points and a time limit, ready for the new solo modes ([#180](https://github.com/Zytronik/blubbio/issues/180)) ([e10c690](https://github.com/Zytronik/blubbio/commit/e10c690834fbf5c21a061c3fe635ab597e120f96))

## [1.14.0](https://github.com/Zytronik/blubbio/compare/v1.13.1...v1.14.0) (2026-12-04)


### Features

* **web:** watch the replay of any time on the sprint leaderboards ([#177](https://github.com/Zytronik/blubbio/issues/177)) ([838b01c](https://github.com/Zytronik/blubbio/commit/838b01cc349fa10a4faa43ca9bf83d1c4e431680))


### Bug Fixes

* **web:** leaving a replay goes back to where you opened it ([#178](https://github.com/Zytronik/blubbio/issues/178)) ([4adcf26](https://github.com/Zytronik/blubbio/commit/4adcf264cd54e04f0f1ec8dd0ef020e84f5bb471))

## [1.13.1](https://github.com/Zytronik/blubbio/compare/v1.13.0...v1.13.1) (2026-12-04)


### Bug Fixes

* **web:** one replay file per match, watched from any player's side ([#175](https://github.com/Zytronik/blubbio/issues/175)) ([06e5dd5](https://github.com/Zytronik/blubbio/commit/06e5dd58146cd8cd61d4587539eff86374f6c43b))

## [1.13.0](https://github.com/Zytronik/blubbio/compare/v1.12.0...v1.13.0) (2026-12-04)


### Features

* admins edit the sprint and versus settings, with a new sprint leaderboard per change ([#172](https://github.com/Zytronik/blubbio/issues/172)) ([24f1059](https://github.com/Zytronik/blubbio/commit/24f105979cf7f81f81a25a72b0aea8647762c589))


### Bug Fixes

* **web:** music plays again in every round of a room's match ([#173](https://github.com/Zytronik/blubbio/issues/173)) ([3411a23](https://github.com/Zytronik/blubbio/commit/3411a23f5cef4790e5a2913225c269561a7f450a))

## [1.12.0](https://github.com/Zytronik/blubbio/compare/v1.11.0...v1.12.0) (2026-12-04)


### Features

* **web:** a match is one replay with all its rounds ([#170](https://github.com/Zytronik/blubbio/issues/170)) ([08785fe](https://github.com/Zytronik/blubbio/commit/08785fe1c3db4c2058b575169803458a0e6666e7))

## [1.11.0](https://github.com/Zytronik/blubbio/compare/v1.10.0...v1.11.0) (2026-12-04)


### Features

* **web:** watch, download and share replays of every game ([#167](https://github.com/Zytronik/blubbio/issues/167)) ([9853bdb](https://github.com/Zytronik/blubbio/commit/9853bdb80458ad33f53f41ad16c7d254ed00d42b))

## [1.10.0](https://github.com/Zytronik/blubbio/compare/v1.9.0...v1.10.0) (2026-12-04)


### Features

* admins watch running sprints and room games live ([#161](https://github.com/Zytronik/blubbio/issues/161)) ([7a21638](https://github.com/Zytronik/blubbio/commit/7a216387761a08c7a623ad06762a3d9162871bb2))
* **web:** ask before leaving a running game ([#163](https://github.com/Zytronik/blubbio/issues/163)) ([853bc0b](https://github.com/Zytronik/blubbio/commit/853bc0b504202635397eeb251c3bf289174ec5ae))


### Bug Fixes

* **visuals:** release pixi's shared resources only with the last board ([#165](https://github.com/Zytronik/blubbio/issues/165)) ([339dc33](https://github.com/Zytronik/blubbio/commit/339dc3396159edc5c56dfa5aa6cb4282da9d4cef))
* **web:** run the game and its countdown before pixi has loaded ([#166](https://github.com/Zytronik/blubbio/issues/166)) ([b7496b7](https://github.com/Zytronik/blubbio/commit/b7496b75561c70b11228e2ac221360840764671f))


### Refactoring

* clean-up run after admin, watching and rooms ([#168](https://github.com/Zytronik/blubbio/issues/168)) ([95a2b43](https://github.com/Zytronik/blubbio/commit/95a2b432ae2deee4a55e0a6597b5ade778261e40))

## [1.9.0](https://github.com/Zytronik/blubbio/compare/v1.8.0...v1.9.0) (2026-12-04)


### Features

* **api:** 1v1 versus matches in rooms, refereed by the server ([#156](https://github.com/Zytronik/blubbio/issues/156)) ([3f9f1b6](https://github.com/Zytronik/blubbio/commit/3f9f1b6f46f477c5f50d84519ac3d7b5f5d55bbf))
* **game:** match engine for 1v1 with rollback for late inputs ([#154](https://github.com/Zytronik/blubbio/issues/154)) ([16851df](https://github.com/Zytronik/blubbio/commit/16851df27b20a55552831f18008bd6d2b81bfa98))
* **shared:** match protocol with input grace, a server referee and client rollback ([#155](https://github.com/Zytronik/blubbio/issues/155)) ([58b99d8](https://github.com/Zytronik/blubbio/commit/58b99d836ea708fca3cc7a82595554d0899ed8a5))
* **web:** play 1v1 versus matches in rooms ([#157](https://github.com/Zytronik/blubbio/issues/157)) ([2060f09](https://github.com/Zytronik/blubbio/commit/2060f092aadb496d05d6785d43e621e234993990))

## [1.8.0](https://github.com/Zytronik/blubbio/compare/v1.7.0...v1.8.0) (2026-12-04)


### Features

* profile pictures on the leaderboard and default pictures for everyone ([#151](https://github.com/Zytronik/blubbio/issues/151)) ([8c33f4b](https://github.com/Zytronik/blubbio/commit/8c33f4bf9defe7e91dbd61c482a66c7fd02b54dd))
* the back key goes back a page in the menus ([#152](https://github.com/Zytronik/blubbio/issues/152)) ([4913a83](https://github.com/Zytronik/blubbio/commit/4913a83230b892e5b0032af17e782917996ab992))

## [1.7.0](https://github.com/Zytronik/blubbio/compare/v1.6.0...v1.7.0) (2026-12-04)


### Features

* admin role with pages for running sprints and all rooms ([#147](https://github.com/Zytronik/blubbio/issues/147)) ([2e117bf](https://github.com/Zytronik/blubbio/commit/2e117bf6fd49bd26a27cc71f691fb7a4d8074bc7))
* in-game sounds, leaderboard dates and log out in the settings ([#150](https://github.com/Zytronik/blubbio/issues/150)) ([aacc094](https://github.com/Zytronik/blubbio/commit/aacc0949fba59c0f12f3de63636c6bb32a82c947))

## [1.6.0](https://github.com/Zytronik/blubbio/compare/v1.5.0...v1.6.0) (2026-12-03)


### Features

* own, national and global sprint leaderboards ([#143](https://github.com/Zytronik/blubbio/issues/143)) ([fab3ec6](https://github.com/Zytronik/blubbio/commit/fab3ec61c9428e1c18eac03bab3fa1d5773129c3))


### Refactoring

* clean-up run ([#141](https://github.com/Zytronik/blubbio/issues/141)) ([daa53be](https://github.com/Zytronik/blubbio/commit/daa53be650dbbe055b59894fc86c23ea12564946))
* **web:** group pages and their components in folders ([#144](https://github.com/Zytronik/blubbio/issues/144)) ([79fbe98](https://github.com/Zytronik/blubbio/commit/79fbe9869ef46d89ac3c595325c233176d2f6865))

## [1.5.0](https://github.com/Zytronik/blubbio/compare/v1.4.0...v1.5.0) (2026-12-03)


### Features

* bring back game stats and the sprint leaderboard ([#137](https://github.com/Zytronik/blubbio/issues/137)) ([3c2ffa6](https://github.com/Zytronik/blubbio/commit/3c2ffa6dc463857c8e2df096ba5457d96d53f24a))
* bringing back v1 sprint settings ([#134](https://github.com/Zytronik/blubbio/issues/134)) ([8bacdab](https://github.com/Zytronik/blubbio/commit/8bacdab7b76d69a9d2ff1cfd3c38e86f30449ee5))
* open a player's profile from their name ([#135](https://github.com/Zytronik/blubbio/issues/135)) ([0858705](https://github.com/Zytronik/blubbio/commit/08587057682afe860e13d603f599960ad50307ce))


### Refactoring

* clean up after stats and the jsdoc removal ([#139](https://github.com/Zytronik/blubbio/issues/139)) ([d661df4](https://github.com/Zytronik/blubbio/commit/d661df42f8259491ff06f69267901cee796f4ffc))
* remove every jsdoc comment ([#138](https://github.com/Zytronik/blubbio/issues/138)) ([c14c31c](https://github.com/Zytronik/blubbio/commit/c14c31c0cafb0e357ee9abece1d549c17538d02a))
* **visuals:** pixi in its own subfolder ([#140](https://github.com/Zytronik/blubbio/issues/140)) ([25adc74](https://github.com/Zytronik/blubbio/commit/25adc74190df6b6738dbad7f63b52fe3f354baed))

## [1.4.0](https://github.com/Zytronik/blubbio/compare/v1.3.0...v1.4.0) (2026-12-01)


### Features

* **web:** play sprint in the browser ([#131](https://github.com/Zytronik/blubbio/issues/131)) ([7b049fc](https://github.com/Zytronik/blubbio/commit/7b049fc47e57f563fec529a619ad4d4e7ce92dbc))

## [1.3.0](https://github.com/Zytronik/blubbio/compare/v1.2.0...v1.3.0) (2026-12-01)


### Features

* bring back multiplayer rooms with a host ([#130](https://github.com/Zytronik/blubbio/issues/130)) ([a2e6c12](https://github.com/Zytronik/blubbio/commit/a2e6c12cef9247c4f84d854605723b12a4d6ad49))
* bring back settings and audio ([#127](https://github.com/Zytronik/blubbio/issues/127)) ([e142603](https://github.com/Zytronik/blubbio/commit/e1426036116ad474b0f416aa72c38f22abe0ef9a))


### Refactoring

* clean up the settings, audio and profile code ([#128](https://github.com/Zytronik/blubbio/issues/128)) ([5c87ebf](https://github.com/Zytronik/blubbio/commit/5c87ebf8c9bb62e46fdd9aa73cbcb97790b6780a))

## [1.2.0](https://github.com/Zytronik/blubbio/compare/v1.1.0...v1.2.0) (2026-12-01)


### Features

* **shared:** add the game engine ([#125](https://github.com/Zytronik/blubbio/issues/125)) ([77380c7](https://github.com/Zytronik/blubbio/commit/77380c7aa50b5d7d9163b76f397674d3f8c1b016))

## [1.1.0](https://github.com/Zytronik/blubbio/compare/v1.0.0...v1.1.0) (2026-12-01)


### Features

* add accounts, guests and every screen as an empty page ([#120](https://github.com/Zytronik/blubbio/issues/120)) ([e62e6c2](https://github.com/Zytronik/blubbio/commit/e62e6c25dac8a9ad9c67286c9495679b412a98c3))


### Refactoring

* clean up comments, dead and duplicate code ([#123](https://github.com/Zytronik/blubbio/issues/123)) ([ecbef9b](https://github.com/Zytronik/blubbio/commit/ecbef9b0dfcf846d5df3cea7f6293d11855a3767))

## 1.0.0 (2026-12-01)


### Features

* **api:** redirect the bare domain to the api docs ([#117](https://github.com/Zytronik/blubbio/issues/117)) ([0f94cca](https://github.com/Zytronik/blubbio/commit/0f94ccaa2a77dc30299e2b634146f4c3cb1894a2))
