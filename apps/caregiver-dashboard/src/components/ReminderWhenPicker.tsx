import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import {
  RECURRENCE_OPTIONS,
  type RecurrenceRule,
} from "../lib/reminderStatus";
import {
  CLOCK_HOURS_12,
  DAY_PERIODS,
  MINUTE_CHIPS,
  WHEN_PRESETS,
  describeLocalInput,
  formatClockFace,
  hourTo12,
  hourTo24,
  isCustomMode,
  isHour12Past,
  isMinutePast,
  isPastLocalInput,
  isPeriodPast,
  joinLocalInput,
  localTimeZoneName,
  matchPreset,
  presetToLocalInput,
  resolveActivePreset,
  splitLocalInput,
  toDateInput,
  type DayPeriod,
  type WhenPreset,
} from "../lib/reminderWhen";

type Props = {
  /** `datetime-local` shaped value (`YYYY-MM-DDTHH:mm`) or "" when unset. */
  when: string;
  onWhenChange: (next: string) => void;
  recurrence: RecurrenceRule;
  onRecurrenceChange: (next: RecurrenceRule) => void;
  /** Unique prefix so two pickers (create + edit) never share input ids. */
  idPrefix: string;
  disabled?: boolean;
  now?: Date;
};

const chipBase =
  "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-tea-garden/40 disabled:cursor-not-allowed disabled:opacity-40";
const chipOff = `${chipBase} border-sand bg-white text-deep-hill hover:border-tea-garden/60`;
const chipOn = `${chipBase} border-tea-garden bg-tea-garden text-rice-white`;

const WHEEL_ITEM_PX = 44;

function WheelColumn<T extends string | number>({
  items,
  value,
  onChange,
  disabled,
  isItemDisabled,
  formatLabel,
  ariaLabel,
}: {
  items: readonly T[];
  value: T;
  onChange: (next: T) => void;
  disabled?: boolean;
  isItemDisabled: (item: T) => boolean;
  formatLabel: (item: T) => string;
  ariaLabel: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<T, HTMLButtonElement>());
  const suppressRef = useRef(false);
  const mountedRef = useRef(false);
  const scrollTimer = useRef(0);

  const scrollToValue = (next: T, behavior: ScrollBehavior) => {
    const root = scrollerRef.current;
    const item = itemRefs.current.get(next);
    if (!root || !item) {
      return;
    }
    suppressRef.current = true;
    const top = item.offsetTop - (root.clientHeight - item.offsetHeight) / 2;
    root.scrollTo({ top, behavior });
    window.setTimeout(
      () => {
        suppressRef.current = false;
      },
      behavior === "smooth" ? 320 : 40,
    );
  };

  useLayoutEffect(() => {
    scrollToValue(value, mountedRef.current ? "smooth" : "instant");
    mountedRef.current = true;
  }, [value]);

  function commitFromScroll() {
    if (suppressRef.current) {
      return;
    }
    const root = scrollerRef.current;
    if (!root) {
      return;
    }
    const center = root.scrollTop + root.clientHeight / 2;
    let best: T | null = null;
    let bestDist = Infinity;
    for (const item of items) {
      if (isItemDisabled(item)) {
        continue;
      }
      const el = itemRefs.current.get(item);
      if (!el) {
        continue;
      }
      const dist = Math.abs(el.offsetTop + el.offsetHeight / 2 - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = item;
      }
    }
    if (best !== null && best !== value) {
      onChange(best);
    }
  }

  function onScroll() {
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(commitFromScroll, 80);
  }

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root || !("onscrollend" in window)) {
      return;
    }
    const onEnd = () => commitFromScroll();
    root.addEventListener("scrollend", onEnd);
    return () => root.removeEventListener("scrollend", onEnd);
  }, [value, items]);

  function step(delta: -1 | 1) {
    const start = items.indexOf(value);
    if (start < 0) {
      return;
    }
    for (let i = start + delta; i >= 0 && i < items.length; i += delta) {
      if (!isItemDisabled(items[i])) {
        onChange(items[i]);
        return;
      }
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) {
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      step(1);
    } else if (event.key === "Home") {
      event.preventDefault();
      const first = items.find((item) => !isItemDisabled(item));
      if (first !== undefined) {
        onChange(first);
      }
    } else if (event.key === "End") {
      event.preventDefault();
      const last = [...items].reverse().find((item) => !isItemDisabled(item));
      if (last !== undefined) {
        onChange(last);
      }
    }
  }

  const valueNow = typeof value === "number" ? value : value === "AM" ? 0 : 1;

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-valuenow={valueNow}
      aria-valuetext={formatLabel(value)}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={onKeyDown}
      className="relative min-w-0 flex-1 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-tea-garden/40"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-1 top-1/2 z-10 h-11 -translate-y-1/2 rounded-xl border border-tea-garden/20 bg-tea-garden/10"
      />
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="time-wheel relative h-[8.25rem] overflow-y-auto overflow-x-hidden overscroll-contain [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]"
      >
        <div aria-hidden style={{ height: WHEEL_ITEM_PX }} />
        {items.map((item) => {
          const on = item === value;
          const past = isItemDisabled(item);
          return (
            <button
              key={String(item)}
              ref={(el) => {
                if (el) {
                  itemRefs.current.set(item, el);
                } else {
                  itemRefs.current.delete(item);
                }
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={-1}
              disabled={disabled || past}
              style={{ height: WHEEL_ITEM_PX }}
              className={`flex w-full snap-center snap-always items-center justify-center text-base tabular-nums transition-colors ${
                on
                  ? "font-semibold text-deep-hill"
                  : past
                    ? "text-mist-blue/35"
                    : "text-mist-blue"
              }`}
              onClick={() => onChange(item)}
            >
              {formatLabel(item)}
            </button>
          );
        })}
        <div aria-hidden style={{ height: WHEEL_ITEM_PX }} />
      </div>
    </div>
  );
}

export function ReminderWhenPicker({
  when,
  onWhenChange,
  recurrence,
  onRecurrenceChange,
  idPrefix,
  disabled = false,
  now: nowProp,
}: Props) {
  const now = nowProp ?? new Date();
  const parts = useMemo(() => splitLocalInput(when), [when]);
  const [explicitCustom, setExplicitCustom] = useState(
    () => Boolean(when) && matchPreset(when, nowProp ?? new Date()) === "custom",
  );
  const customOpen = isCustomMode(explicitCustom);
  const activePreset = resolveActivePreset(when, explicitCustom, now);
  const todayStr = toDateInput(now);
  const dateStr = parts?.date ?? todayStr;
  const hour = parts?.hour ?? 20;
  const minute = parts?.minute ?? 0;
  const { hour12, period } = hourTo12(hour);
  const isPast = isPastLocalInput(when, now);
  const summary = describeLocalInput(when);

  useEffect(() => {
    if (!when) {
      setExplicitCustom(false);
    }
  }, [when]);

  function write(nextHour24: number, nextMinute: number, nextDate = dateStr) {
    onWhenChange(
      joinLocalInput({ date: nextDate, hour: nextHour24, minute: nextMinute }),
    );
  }

  function pickPreset(preset: WhenPreset) {
    if (preset === "custom") {
      setExplicitCustom(true);
      if (!when) {
        write(hour, minute);
      }
      return;
    }
    setExplicitCustom(false);
    onWhenChange(presetToLocalInput(preset, now));
  }

  function setDate(next: string) {
    if (!next) {
      return;
    }
    write(hour, minute, next);
  }

  function setHour12(nextHour12: number) {
    write(hourTo24(nextHour12, period), minute);
  }

  function setPeriod(nextPeriod: DayPeriod) {
    write(hourTo24(hour12, nextPeriod), minute);
  }

  function setMinute(nextMinute: number) {
    write(hour, nextMinute);
  }

  const minuteItems = useMemo(() => {
    if ((MINUTE_CHIPS as readonly number[]).includes(minute)) {
      return MINUTE_CHIPS;
    }
    return [...MINUTE_CHIPS, minute].sort((a, b) => a - b);
  }, [minute]);

  return (
    <div className="space-y-4">
      <fieldset disabled={disabled} className="space-y-2">
        <legend className="text-sm font-medium text-deep-hill">When</legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick picks">
          {WHEN_PRESETS.map((preset) => {
            const past =
              preset.id !== "custom" &&
              isPastLocalInput(presetToLocalInput(preset.id, now), now);
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={activePreset === preset.id}
                disabled={past}
                className={activePreset === preset.id ? chipOn : chipOff}
                onClick={() => pickPreset(preset.id)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {customOpen ? (
        <label
          htmlFor={`${idPrefix}-date`}
          className="block text-sm font-medium text-deep-hill"
        >
          Date
          <input
            id={`${idPrefix}-date`}
            type="date"
            min={todayStr}
            disabled={disabled}
            value={dateStr}
            onChange={(event) => setDate(event.target.value)}
            className="mt-1.5 w-full max-w-xs rounded-xl border border-sand bg-sand/20 px-3.5 py-2.5 focus:border-tea-garden focus:bg-white focus:outline-none focus:ring-1 focus:ring-tea-garden"
          />
        </label>
      ) : null}

      <div className="max-w-sm">
        <p className="text-sm font-medium text-deep-hill">Time</p>
        <div className="mt-1.5 overflow-hidden rounded-[1.75rem] border border-sand bg-gradient-to-b from-white to-sand/50 px-3 pb-3 pt-2 shadow-inner">
          <p className="mb-1 text-center font-serif text-2xl tabular-nums tracking-tight text-deep-hill">
            {formatClockFace(hour, minute)}
          </p>
          <div className="grid grid-cols-3 gap-1">
            <p className="text-center text-[11px] font-semibold uppercase tracking-wider text-mist-blue">
              Hour
            </p>
            <p className="text-center text-[11px] font-semibold uppercase tracking-wider text-mist-blue">
              Minute
            </p>
            <p className="text-center text-[11px] font-semibold uppercase tracking-wider text-mist-blue">
              AM/PM
            </p>
            <WheelColumn
              items={CLOCK_HOURS_12}
              value={hour12}
              onChange={setHour12}
              disabled={disabled}
              isItemDisabled={(item) => isHour12Past(dateStr, item, period, now)}
              formatLabel={(item) => String(item)}
              ariaLabel="Hour"
            />
            <WheelColumn
              items={minuteItems}
              value={minute}
              onChange={setMinute}
              disabled={disabled}
              isItemDisabled={(item) => isMinutePast(dateStr, hour, item, now)}
              formatLabel={(item) => `:${String(item).padStart(2, "0")}`}
              ariaLabel="Minute"
            />
            <WheelColumn
              items={DAY_PERIODS}
              value={period}
              onChange={setPeriod}
              disabled={disabled}
              isItemDisabled={(item) => isPeriodPast(dateStr, item, now)}
              formatLabel={(item) => item}
              ariaLabel="AM or PM"
            />
          </div>
        </div>
      </div>

      <fieldset disabled={disabled}>
        <legend className="text-sm font-medium text-deep-hill">Repeat</legend>
        <div
          className="mt-1.5 inline-flex rounded-xl border border-sand bg-sand/30 p-1"
          role="radiogroup"
          aria-label="Repeat"
        >
          {RECURRENCE_OPTIONS.map((option) => {
            const on = recurrence === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={on}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                  on
                    ? "bg-white text-deep-hill shadow-xs"
                    : "text-mist-blue hover:text-deep-hill"
                }`}
                onClick={() => onRecurrenceChange(option.value)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-xs text-mist-blue">
          {recurrence === "once"
            ? "Fires once and stays in history after it is marked done."
            : recurrence === "daily"
              ? "Rolls to the same time tomorrow when the elder marks it done."
              : "Rolls to the same time next week when the elder marks it done."}
        </p>
      </fieldset>

      <p
        className={`text-xs ${isPast ? "font-medium text-gamosa-red" : "text-mist-blue"}`}
        role={isPast ? "alert" : undefined}
      >
        {isPast
          ? "That time has already passed. Pick a later time."
          : summary
            ? `${summary} · ${localTimeZoneName()} (the elder's phone shows this in their own time)`
            : `Times are in ${localTimeZoneName()}.`}
      </p>
    </div>
  );
}
