# typedrill

Typing trainer for accuracy and speed. React + TypeScript + Vite, progress stored in localStorage.

- Learn: a 61-lesson path (letters by hand and row, frequent pairs and triplets, word parts, movements,
  Shift technique incl. ALL CAPS and camelCase, number row and number formats, symbols by finger, paths,
  email, code and shell, speed work). Lessons pass at 95-97% accuracy plus a target scaled from your pace.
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
