import { useState, useRef, useId } from 'react';
import { resolveGuess, suggest } from '../utils/game';
import styles from './GuessInput.module.css';

// Type a country; suggestions follow the typing. Enter takes an exact
// match first, then the highlighted suggestion.
export default function GuessInput({ geo, guessed, disabled, onGuess, onUnknown }) {
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const input = useRef(null);
  const listId = useId();
  const list = open ? suggest(geo, text, guessed) : [];

  const submit = (i) => {
    setText(''); setOpen(false); setActive(0);
    onGuess(i);
    input.current?.focus();
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (disabled || !text.trim()) return;
    const exact = resolveGuess(geo, text);
    if (exact >= 0) return submit(exact);
    if (list.length) return submit(list[Math.min(active, list.length - 1)]);
    onUnknown(text.trim());
  };

  const onKeyDown = (e) => {
    if (!list.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length);
    } else if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div className={styles.wrap}>
      <form className={styles.form} onSubmit={onSubmit} autoComplete="off">
        <input
          ref={input}
          className={styles.input}
          value={text}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0); }}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onFocus={() => setOpen(true)}
          placeholder="Type a country"
          aria-label="Guess a country"
          role="combobox"
          aria-expanded={list.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={list.length ? `${listId}-${active}` : undefined}
          autoCapitalize="words"
          autoCorrect="off"
          spellCheck="false"
          enterKeyHint="go"
          disabled={disabled}
        />
        <button className={styles.go} type="submit" disabled={disabled || !text.trim()}>Guess</button>
      </form>
      {list.length > 0 && (
        <ul className={styles.list} id={listId} role="listbox">
          {list.map((i, k) => (
            <li
              key={i}
              id={`${listId}-${k}`}
              role="option"
              aria-selected={k === active}
              className={k === active ? styles.on : ''}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => submit(i)}
            >
              {geo.countries[i].n}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
