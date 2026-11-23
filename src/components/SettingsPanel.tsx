import type { CaseMode, Complexity, Language, Mode, Settings } from '../types'

interface Props {
  settings: Settings
  onChange: (s: Settings) => void
}

interface Opt<T> {
  value: T
  label: string
  title?: string
}

function Group<T extends string | number>({
  label,
  value,
  options,
  onPick,
}: {
  label: string
  value: T
  options: Opt<T>[]
  onPick: (v: T) => void
}) {
  return (
    <div className="group">
      <span className="group-label">{label}</span>
      <div className="seg">
        {options.map((o) => (
          <button
            key={String(o.value)}
            className={o.value === value ? 'active' : ''}
            title={o.title}
            onClick={() => onPick(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const modes: Opt<Mode>[] = [
  { value: 'words', label: 'Words' },
  { value: 'timed', label: 'Timed' },
  { value: 'weak', label: 'Weak spots', title: 'Drill words that contain your most error-prone letter sequences' },
]
const languages: Opt<Language>[] = [
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
  { value: 'mixed', label: 'Mixed' },
]
const complexities: Opt<Complexity>[] = [
  { value: 'easy', label: 'Easy', title: 'Short common words' },
  { value: 'medium', label: 'Medium', title: 'Common 5-8 letter words' },
  { value: 'hard', label: 'Hard', title: 'Long and unusual words' },
  { value: 'expert', label: 'Expert', title: 'Hard words plus numbers and punctuation' },
]
const cases: Opt<CaseMode>[] = [
  { value: 'lower', label: 'lower' },
  { value: 'capitalized', label: 'Capitalized' },
  { value: 'upper', label: 'UPPER' },
  { value: 'mixed', label: 'MiXeD', title: 'Random mix of lower, Capitalized and UPPER words' },
  { value: 'sentence', label: 'Sentences.', title: 'Sentence case with punctuation' },
]

export function SettingsPanel({ settings, onChange }: Props) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...settings, [k]: v })

  return (
    <div className="settings">
      <Group label="Mode" value={settings.mode} options={modes} onPick={(v) => set('mode', v)} />
      {settings.mode === 'timed' ? (
        <Group
          label="Seconds"
          value={settings.duration}
          options={[30, 60, 120].map((n) => ({ value: n, label: String(n) }))}
          onPick={(v) => set('duration', v)}
        />
      ) : (
        <Group
          label="Words"
          value={settings.wordCount}
          options={[10, 25, 50, 100].map((n) => ({ value: n, label: String(n) }))}
          onPick={(v) => set('wordCount', v)}
        />
      )}
      <Group label="Language" value={settings.language} options={languages} onPick={(v) => set('language', v)} />
      <Group
        label="Complexity"
        value={settings.complexity}
        options={complexities}
        onPick={(v) => set('complexity', v)}
      />
      <Group label="Case" value={settings.caseMode} options={cases} onPick={(v) => set('caseMode', v)} />
      <div className="group">
        <span className="group-label">Accuracy</span>
        <div className="toggles">
          <label title="The cursor will not advance until you type the correct key">
            <input
              type="checkbox"
              checked={settings.stopOnError}
              onChange={(e) => set('stopOnError', e.target.checked)}
            />
            Stop on error
          </label>
          <label>
            <input
              type="checkbox"
              checked={settings.allowBackspace}
              disabled={settings.stopOnError}
              onChange={(e) => set('allowBackspace', e.target.checked)}
            />
            Allow backspace
          </label>
        </div>
      </div>
    </div>
  )
}
