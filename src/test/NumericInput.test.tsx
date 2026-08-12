import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { NumericInput, OptionalNumericInput } from '@/components/inputs/NumericInput';

function Wrapper({ initial, onChangeSpy }: { initial: number; onChangeSpy: (n: number) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <NumericInput
      aria-label="field"
      value={value}
      onChange={(n) => {
        setValue(n);
        onChangeSpy(n);
      }}
    />
  );
}

describe('NumericInput', () => {
  it('allows clearing the field and typing a new number', () => {
    const spy = vi.fn();
    render(<Wrapper initial={12} onChangeSpy={spy} />);
    const input = screen.getByLabelText('field') as HTMLInputElement;
    expect(input.value).toBe('12');

    fireEvent.change(input, { target: { value: '' } });
    expect(input.value).toBe('');
    expect(spy).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: '3' } });
    expect(input.value).toBe('3');
    expect(spy).toHaveBeenLastCalledWith(3);
  });

  it('snaps the field back on blur when left empty', () => {
    const spy = vi.fn();
    render(<Wrapper initial={7} onChangeSpy={spy} />);
    const input = screen.getByLabelText('field') as HTMLInputElement;

    fireEvent.change(input, { target: { value: '' } });
    expect(input.value).toBe('');
    fireEvent.blur(input);
    expect(input.value).toBe('7');
    expect(spy).not.toHaveBeenCalled();
  });

  it('ignores non-digit input', () => {
    const spy = vi.fn();
    render(<Wrapper initial={5} onChangeSpy={spy} />);
    const input = screen.getByLabelText('field') as HTMLInputElement;

    fireEvent.change(input, { target: { value: '5a' } });
    expect(input.value).toBe('5');
    expect(spy).not.toHaveBeenCalled();
  });

  it('resyncs when the external value changes (conflict resolution)', () => {
    function OuterControlled() {
      const [value, setValue] = useState(10);
      return (
        <>
          <NumericInput aria-label="field" value={value} onChange={setValue} />
          <button onClick={() => setValue(99)}>set remote</button>
        </>
      );
    }
    render(<OuterControlled />);
    const input = screen.getByLabelText('field') as HTMLInputElement;
    expect(input.value).toBe('10');
    fireEvent.click(screen.getByText('set remote'));
    expect(input.value).toBe('99');
  });
});

describe('OptionalNumericInput', () => {
  it('commits null when cleared', () => {
    const spy = vi.fn();
    function W() {
      const [value, setValue] = useState<number | null>(4);
      return (
        <OptionalNumericInput
          aria-label="opt"
          value={value}
          onChange={(n) => {
            setValue(n);
            spy(n);
          }}
        />
      );
    }
    render(<W />);
    const input = screen.getByLabelText('opt') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '' } });
    expect(spy).toHaveBeenLastCalledWith(null);
    expect(input.value).toBe('');
  });
});
