import { useState } from 'react';

// Shared base props for both variants.
interface BaseProps {
  className?: string;
  placeholder?: string;
  min?: number;
  title?: string;
  'aria-label'?: string;
}

interface NumericInputProps extends BaseProps {
  value: number;
  onChange: (n: number) => void;
}

interface OptionalNumericInputProps extends BaseProps {
  value: number | null;
  onChange: (n: number | null) => void;
}

// Text-backed numeric input. Holds a string buffer internally so the user
// can transiently clear the field or type intermediate values (e.g. "-")
// without the controlled-input contract clamping them back to the last
// committed number. Commits a parsed number to `onChange` only when the
// buffer is a valid integer.
//
// When the external `value` changes in a way that doesn't match our last
// commit (e.g. "use remote" conflict resolution), the buffer resyncs —
// detected during render via the lastCommitted state, not an effect.
//
// On blur with an empty buffer, the field snaps back to the last
// committed value. Use <OptionalNumericInput> when the field genuinely
// represents `number | null`.
export function NumericInput({ value, onChange, className, placeholder, min, title, ...rest }: NumericInputProps) {
  const [buffer, setBuffer] = useState<string>(String(value));
  const [lastCommitted, setLastCommitted] = useState<number>(value);

  if (value !== lastCommitted && String(value) !== buffer) {
    setLastCommitted(value);
    setBuffer(String(value));
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw !== '' && !/^-?\d*$/.test(raw)) return;
    setBuffer(raw);
    if (raw === '' || raw === '-') return;
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    if (min != null && parsed < min) return;
    setLastCommitted(parsed);
    onChange(parsed);
  };

  const handleBlur = () => {
    if (buffer === '' || buffer === '-') {
      setBuffer(String(value));
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={buffer}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
      placeholder={placeholder}
      title={title}
      aria-label={rest['aria-label']}
    />
  );
}

// Same as NumericInput but allows an empty buffer to commit as `null`.
// Use for optional numeric fields like EV or creature count.
export function OptionalNumericInput({ value, onChange, className, placeholder, min, title, ...rest }: OptionalNumericInputProps) {
  const [buffer, setBuffer] = useState<string>(value == null ? '' : String(value));
  const [lastCommitted, setLastCommitted] = useState<number | null>(value);

  const bufferMatchesValue = value == null ? buffer === '' : String(value) === buffer;
  if (value !== lastCommitted && !bufferMatchesValue) {
    setLastCommitted(value);
    setBuffer(value == null ? '' : String(value));
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw !== '' && !/^-?\d*$/.test(raw)) return;
    setBuffer(raw);
    if (raw === '') {
      setLastCommitted(null);
      onChange(null);
      return;
    }
    if (raw === '-') return;
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    if (min != null && parsed < min) return;
    setLastCommitted(parsed);
    onChange(parsed);
  };

  const handleBlur = () => {
    if (buffer === '-') {
      setBuffer(value == null ? '' : String(value));
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={buffer}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
      placeholder={placeholder}
      title={title}
      aria-label={rest['aria-label']}
    />
  );
}
