import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { CheckIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import { THEME_PRESETS, type AppTheme } from '../types';

function ThemeSwatch({ theme }: { theme: AppTheme }) {
  const { background, heading, primary } = theme.colors;
  return (
    <span
      aria-hidden="true"
      className="flex h-6 w-8 shrink-0 items-center justify-center gap-0.5 rounded-md border border-white/20 text-[11px] font-bold"
      style={{ backgroundColor: background, color: heading, fontFamily: theme.fonts.heading }}
    >
      {theme.family === 'blossom' ? '✿' : 'Aa'}
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: primary }} />
    </span>
  );
}

export default function ThemePicker({ theme, onChange }: {
  theme: AppTheme;
  onChange: (theme: AppTheme) => void;
}) {
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const selectedIndex = THEME_PRESETS.findIndex(preset => preset.name === theme.name);
  const isOpen = activeIndex !== null;

  useEffect(() => {
    if (activeIndex !== null) options.current[activeIndex]?.focus();
  }, [activeIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setActiveIndex(null);
    };
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [isOpen]);

  const close = () => {
    setActiveIndex(null);
    trigger.current?.focus();
  };

  const handleListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (activeIndex === null) return;
    const last = THEME_PRESETS.length - 1;
    switch (event.key) {
      case 'ArrowDown': setActiveIndex(Math.min(activeIndex + 1, last)); break;
      case 'ArrowUp': setActiveIndex(Math.max(activeIndex - 1, 0)); break;
      case 'Home': setActiveIndex(0); break;
      case 'End': setActiveIndex(last); break;
      case 'Escape':
        event.stopPropagation();
        close();
        break;
      default: return;
    }
    event.preventDefault();
  };

  return (
    <div
      ref={root}
      className="relative"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setActiveIndex(null);
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`Document theme: ${theme.name}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        onClick={() => setActiveIndex(isOpen ? null : selectedIndex)}
        onKeyDown={event => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          setActiveIndex(selectedIndex);
          options.current[selectedIndex]?.focus();
        }}
        className="flex h-10 w-full items-center gap-2 rounded-xl border border-docit-border bg-docit-surface px-2.5 text-left text-xs font-semibold text-docit-text hover:border-docit-border-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-docit-accent-glow"
      >
        <ThemeSwatch theme={theme} />
        <span className="min-w-0 flex-1 truncate">{theme.name}</span>
        <ChevronDownIcon aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 text-docit-text-muted ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div
          id={listId}
          role="listbox"
          aria-label="Document themes"
          onKeyDown={handleListKey}
          className="mt-1 max-h-56 overflow-y-auto rounded-xl border border-docit-border-light bg-docit-surface p-1 shadow-xl md:absolute md:inset-x-0 md:top-full md:z-20"
        >
          {THEME_PRESETS.map((preset, index) => (
            <button
              key={preset.name}
              ref={element => { options.current[index] = element; }}
              type="button"
              role="option"
              aria-selected={index === selectedIndex}
              tabIndex={-1}
              onClick={() => {
                onChange(preset);
                close();
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-docit-text hover:bg-docit-elevated focus:bg-docit-elevated focus:outline-none focus:ring-1 focus:ring-inset focus:ring-docit-accent-glow ${index === selectedIndex ? 'bg-docit-accent-subtle' : ''}`}
            >
              <ThemeSwatch theme={preset.name === theme.name ? theme : preset} />
              <span className="min-w-0 flex-1">{preset.name}</span>
              {index === selectedIndex && <CheckIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
