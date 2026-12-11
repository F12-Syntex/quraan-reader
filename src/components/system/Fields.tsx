'use client';

/*
 * SearchField anatomy adapted from the 21st.dev "HeroUI Search Field"
 * (https://21st.dev/@hero_ui/components/heroui-search-field): a group of search glyph, input and a
 * clear button that appears only with a value. Rebuilt without HeroUI: a native input (type
 * "search" keeps the platform keyboard's Search key) on a fill-tertiary capsule, iOS proportions.
 * TextField and NumberField share the same field shell.
 */

import { forwardRef, useId } from 'react';
import { Search, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const shell =
  'flex h-11 w-full items-center gap-2 rounded-[var(--radius-md)] bg-fill-tertiary px-3 text-body text-label ' +
  'transition-shadow duration-[var(--dur-fast)] focus-within:shadow-[0_0_0_2px_var(--focus)] ' +
  'has-[[aria-invalid=true]]:shadow-[0_0_0_1.5px_var(--mistake-text)]';
const inputCls = 'min-w-0 flex-1 bg-transparent outline-none placeholder:text-label-tertiary disabled:opacity-40';

export const SearchField = forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
    value: string;
    onValueChange(value: string): void;
    /** "capsule" for palettes and list headers, "field" for forms. */
    shape?: 'capsule' | 'field';
  }
>(function SearchField({ value, onValueChange, shape = 'capsule', className, placeholder = 'Search', ...rest }, ref) {
  return (
    <div data-search-field className={cn(shell, shape === 'capsule' && 'h-10 rounded-full', className)}>
      <Search className="size-[1.05rem] shrink-0 text-label-secondary" strokeWidth={2.2} aria-hidden />
      <input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={placeholder}
        aria-label={rest['aria-label'] ?? placeholder}
        className={cn(inputCls, '[&::-webkit-search-cancel-button]:hidden')}
        {...rest}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear"
          onClick={() => onValueChange('')}
          className="press focus-ring -mr-1 flex size-7 shrink-0 items-center justify-center rounded-full text-label-tertiary outline-none hover:text-label-secondary"
        >
          <XCircle className="size-[1.1rem] fill-current stroke-[var(--canvas)]" aria-hidden />
        </button>
      )}
    </div>
  );
});

/** A labelled text field with an optional hint or error line. */
export const TextField = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string; optional?: boolean }
>(function TextField({ label, hint, error, optional, className, id, ...rest }, ref) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const noteId = `${fieldId}-note`;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={fieldId} className="px-1 text-footnote font-semibold text-label-secondary">
        {label}
        {optional && <span className="ml-1 font-normal text-label-secondary">(optional)</span>}
      </label>
      <div className={shell}>
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? noteId : undefined}
          className={inputCls}
          {...rest}
        />
      </div>
      {(error || hint) && (
        <p id={noteId} className={cn('px-1 text-footnote', error ? 'text-mistake-text' : 'text-label-secondary')}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
});

/** A compact numeric field (Pages from / to). Tabular digits, centred. */
export const NumberField = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: string }>(
  function NumberField({ label, className, id, ...rest }, ref) {
    const autoId = useId();
    const fieldId = id ?? autoId;
    return (
      <div className={cn('flex flex-col gap-1.5', className)}>
        <label htmlFor={fieldId} className="px-1 text-footnote font-semibold text-label-secondary">
          {label}
        </label>
        <div className={cn(shell, 'justify-center')}>
          <input ref={ref} id={fieldId} type="number" inputMode="numeric" className={cn(inputCls, 'text-center tabular-nums')} {...rest} />
        </div>
      </div>
    );
  },
);
