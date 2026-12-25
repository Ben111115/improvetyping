# typedrill

Typing trainer for accuracy and speed. React + TypeScript + Vite, progress stored in localStorage.

- Learn: generated learning paths, switchable on the Learn page:
  - English and Deutsch (about 900 lessons each): keys from zero, two at a time with their fingers, then
    capitals and punctuation, the most frequent words in small bands with word-combination and letter-pattern
    lessons in between, number row, movements, symbols, real text and mastery.
  - Numbers & symbols (about 120 lessons): digits by finger pair, number formats, the symbols above the
    numbers, pinky and punctuation keys, and real-world syntax (email, paths, code, shell).
    Lessons pass at 90-96% accuracy plus a target scaled from your pace. Progress is kept per path and layout.
    "Skip basics" leaves out the from-zero key lessons for people who already type with ten fingers. A lesson turns solid green once typed at your goal speed.
- Rewards: XP and levels, a daily streak (10 minutes a day), 1-3 stars per lesson (passed, 98%+ accuracy, goal
  speed), badges and personal bests. Progress has a practice calendar and a Start over button.
- Games: Word rain (combos, slow time, boss words), Sprint race against the ghost of your best run, Survival
  against a speeding wall, Key hunt for single keys and symbols, Phrase chain for common word pairs, and a
  daily challenge.
- Keyboard layouts: My layout (US with umlauts on AltGr), US QWERTY and Deutsch QWERTZ. The keyboard guide,
  heatmap and lessons follow the chosen layout; on My layout and US the lessons leave out ä ö ü ß.
- Pace: starts a bit under your recent speed, climbs 1-2 wpm with each pass up to your goal, and eases
  off after a few accurate-but-slow runs. Adjustable by hand.
- Opposite-hand Shift: capitals and symbols typed with the same-hand Shift count as errors (togglable,
  always on in Shift and symbol lessons). Holding one Shift through an all-caps word is allowed.
- Keyboard guide: next key, its finger and which Shift to use
- Modes: word count, timed, weak-key drill (targets your slowest / most error-prone keys and letter pairs)
- Language: English, Deutsch (umlauts), mixed
- Complexity: easy, medium, hard, expert (numbers and punctuation)
- Case: lower, Capitalized, UPPER, mixed, sentences
- Accuracy: stop-on-error, optional backspace
- Stats: WPM and accuracy trends, keyboard heatmap (error rate / slowness), weakest keys and pairs

```sh
npm install
npm run dev
npm test
npm run lint
npm run build
```
