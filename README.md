# typedrill

Typing trainer for accuracy and speed. React + TypeScript + Vite, progress stored in localStorage.

- Learn: a 31-lesson path (letters, frequent pairs and triplets, awkward movements, Shift technique,
  number row, symbols by finger, code, speed bursts). A lesson passes at 95-97% accuracy plus a speed
  goal scaled from your chosen goal WPM; raising the goal reopens the path.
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
