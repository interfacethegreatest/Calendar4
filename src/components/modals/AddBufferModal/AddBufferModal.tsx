"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import styles from "./AddBufferModal.module.css";

/* ==================================================
   Buffer duration options
   ================================================== */

const durations = [
  { label: "15 minutes", minutes: 15 },
  { label: "30 minutes", minutes: 30 },
  { label: "45 minutes", minutes: 45 },
  { label: "1 hour", minutes: 60 },
  { label: "1.5 hours", minutes: 90 },
  { label: "2 hours", minutes: 120 },
  { label: "2.5 hours", minutes: 150 },
] as const;

const sides = ["before", "after"] as const;

type Side = (typeof sides)[number];

/* ==================================================
   Types
   ================================================== */

export type BufferOption =
  (typeof durations)[number]["label"];

export type AdvancedBuffers = Record<
  Side,
  BufferOption | null
> & {
  color?: string;
};

export type BufferDetails = {
  title: string;
  duration: BufferOption;
  startLocation: string;
  endLocation: string;
};

export type AdvancedBufferDetails = Record<
  Side,
  BufferDetails | null
>;

type Props = {
  isOpen: boolean;

  position: {
    top: number;
    left: number;
  };

  modalRef: RefObject<HTMLDivElement | null>;

  value: BufferOption | null;

  onSelect: (value: BufferOption) => void;

  onClose: () => void;

  eventTitle?: string;

  initialAdvancedBuffers?: AdvancedBuffers;

  initialAdvancedDetails?: AdvancedBufferDetails;

  onSaveAdvanced?: (
    buffers: AdvancedBuffers,
    details: AdvancedBufferDetails,
  ) => void;
};

/* ==================================================
   Create a new buffer
   ================================================== */

function newBuffer(
  duration: BufferOption = "30 minutes",
): BufferDetails {
  return {
    title: "Buffer",
    duration,
    startLocation: "",
    endLocation: "",
  };
}

/* ==================================================
   Buffer editor fields
   ================================================== */

function BufferFields({
  side,
  buffer,
  onChange,
}: {
  side: Side;
  buffer: BufferDetails;
  onChange: (buffer: BufferDetails) => void;
}) {
  const id = useId();

  const minutes =
    durations.find(
      ({ label }) => label === buffer.duration,
    )?.minutes ?? 30;

  const hours = Math.floor(minutes / 60);

  const minuteOptions = durations.filter(
    (option) => Math.floor(option.minutes / 60) === hours,
  );

  function changeHours(nextHours: number) {
    const options = durations.filter(
      (option) =>
        Math.floor(option.minutes / 60) === nextHours,
    );

    const next =
      options.find(
        (option) => option.minutes % 60 === minutes % 60,
      ) ?? options[0];

    if (next) {
      onChange({
        ...buffer,
        duration: next.label,
      });
    }
  }

  const origin = buffer.startLocation.trim();

  const destination = buffer.endLocation.trim();

  const route = new URLSearchParams({
    api: "1",
    origin,
    destination,
  });

  return (
    <div
      data-buffer-ui="card"
      role="group"
      aria-label={`Buffer ${side} details`}
    >
      {/* Buffer title */}

      <div data-buffer-ui="row">
        <label htmlFor={`${id}-title`}>
          Title
        </label>

        <div data-buffer-ui="title-field">
          <span aria-hidden="true">⏰</span>

          <input
            id={`${id}-title`}
            value={buffer.title}
            placeholder="Buffer"
            onChange={(event) =>
              onChange({
                ...buffer,
                title: event.target.value,
              })
            }
          />
        </div>
      </div>

      {/* Buffer duration */}

      <div
        data-buffer-ui="row"
        role="group"
        aria-label="Duration"
      >
        <span>Duration</span>

        <div data-buffer-ui="duration">
          {/* Hours */}

          <label>
            <span data-buffer-ui="select">
              <select
                aria-label={`Buffer ${side} hours`}
                value={hours}
                onChange={(event) =>
                  changeHours(Number(event.target.value))
                }
              >
                {[0, 1, 2].map((hour) => (
                  <option
                    key={hour}
                    value={hour}
                  >
                    {hour}
                  </option>
                ))}
              </select>
            </span>

            <span>hr</span>
          </label>

          {/* Minutes */}

          <label>
            <span data-buffer-ui="select">
              <select
                aria-label={`Buffer ${side} minutes`}
                value={buffer.duration}
                onChange={(event) => {
                  const option = minuteOptions.find(
                    ({ label }) =>
                      label === event.target.value,
                  );

                  if (option) {
                    onChange({
                      ...buffer,
                      duration: option.label,
                    });
                  }
                }}
              >
                {minuteOptions.map(
                  ({ label, minutes }) => (
                    <option
                      key={label}
                      value={label}
                    >
                      {minutes % 60}
                    </option>
                  ),
                )}
              </select>
            </span>

            <span>min</span>
          </label>
        </div>
      </div>

      {/* Travel ETA */}

      <div data-buffer-ui="route-heading">
        <span>Travel ETA</span>

        <span data-buffer-ui="maps">
          <i aria-hidden="true" />

          Google Maps
        </span>
      </div>

      {/* Starting and final locations */}

      <div data-buffer-ui="locations">
        <span
          data-buffer-ui="origin"
          aria-hidden="true"
        />

        <input
          aria-label={`Buffer ${side} starting location`}
          placeholder="Add starting location"
          value={buffer.startLocation}
          onChange={(event) =>
            onChange({
              ...buffer,
              startLocation: event.target.value,
            })
          }
        />

        <svg
          data-buffer-ui="pin"
          aria-hidden="true"
          width="14"
          height="17"
          viewBox="0 0 16 20"
          fill="none"
          stroke="#417dff"
          strokeWidth="1.7"
        >
          <path
            d="M8 18s5-6 5-11a5 5 0 0 0-10 0c0 5 5 11 5 11Z"
          />

          <circle
            cx="8"
            cy="7"
            r="1.5"
          />
        </svg>

        <input
          aria-label={`Buffer ${side} final location`}
          placeholder="Add final location"
          value={buffer.endLocation}
          onChange={(event) =>
            onChange({
              ...buffer,
              endLocation: event.target.value,
            })
          }
        />
      </div>

      {/* Get ETA button */}

      <div data-buffer-ui="eta-action">
        {origin && destination ? (
          <a
            data-buffer-ui="action"
            href={`https://www.google.com/maps/dir/?${route}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get ETA in Google Maps (opens in a new tab)"
          >
            Get ETA
          </a>
        ) : (
          <button
            type="button"
            data-buffer-ui="action"
            disabled
          >
            Get ETA
          </button>
        )}
      </div>
    </div>
  );
}

/* ==================================================
   Main AddBufferModal component
   ================================================== */

export default function AddBufferModal({
  isOpen,
  position,
  modalRef,
  value,
  onSelect,
  onClose,
  eventTitle = "(No title)",
  initialAdvancedBuffers,
  initialAdvancedDetails,
  onSaveAdvanced,
}: Props) {
  const id = useId();

  const titleRef = useRef<HTMLHeadingElement>(null);

  /* ==================================================
     Modal views
     ================================================== */

  const [view, setView] = useState<
    "menu" | "manage" | "editor"
  >("menu");

  /* ==================================================
     Saved buffer state
     ================================================== */

  const [saved, setSaved] =
    useState<AdvancedBufferDetails>(() => {
      if (initialAdvancedDetails) {
        return initialAdvancedDetails;
      }

      const before = initialAdvancedBuffers?.before;
      const after = initialAdvancedBuffers?.after;

      return {
        before: before ? newBuffer(before) : null,
        after: after ? newBuffer(after) : null,
      };
    });

  const [draft, setDraft] = useState(saved);

  /* ==================================================
     Colour picker state
     ================================================== */

  const [savedColor, setSavedColor] =
    useState("#039be5");

  const [draftColor, setDraftColor] =
    useState(savedColor);

  // Restore the previous colour when cancelling an edit.

  const colorOnEditorOpen = useRef(savedColor);

  /* ==================================================
     Modal navigation state
     ================================================== */

  const [returnSide, setReturnSide] =
    useState<Side | null>(null);

  const dialogOpen = isOpen && view !== "menu";

  /* ==================================================
     Close or cancel
     ================================================== */

  const dismiss = useCallback(() => {
    if (view === "editor") {
      setDraftColor(colorOnEditorOpen.current);
      setView("manage");
    } else {
      onClose();
    }
  }, [onClose, view]);

  /* ==================================================
     Reset modal when closed
     ================================================== */

  useEffect(() => {
    if (!isOpen) {
      setView("menu");
      setReturnSide(null);

      return;
    }

    const opener = document.activeElement;

    return () => {
      if (
        opener instanceof HTMLElement &&
        opener.isConnected
      ) {
        opener.focus();
      }
    };
  }, [isOpen]);

  /* ==================================================
     Prevent background scrolling
     ================================================== */

  useEffect(() => {
    if (!dialogOpen) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [dialogOpen]);

  /* ==================================================
     Manage keyboard focus
     ================================================== */

  useEffect(() => {
    if (!dialogOpen) return;

    const trigger =
      view === "manage" && returnSide
        ? modalRef.current?.querySelector<HTMLButtonElement>(
            `[data-side="${returnSide}"]`,
          )
        : null;

    (trigger ?? titleRef.current)?.focus({
      preventScroll: true,
    });
  }, [dialogOpen, modalRef, returnSide, view]);

  /* ==================================================
     Escape key and keyboard navigation
     ================================================== */

  useEffect(() => {
    if (!isOpen) return;

    function handleKey(event: KeyboardEvent) {
      if (event.defaultPrevented) return;

      if (event.key === "Escape") {
        event.preventDefault();

        dismiss();

        return;
      }

      if (
        event.key !== "Tab" ||
        !dialogOpen ||
        !modalRef.current
      ) {
        return;
      }

      const dialog = modalRef.current;

      const controls =
        dialog.querySelectorAll<HTMLElement>(
          "button:enabled, input:enabled, select:enabled, a[href]",
        );

      const first = controls[0];

      const last = controls[controls.length - 1];

      const active = document.activeElement;

      if (!dialog.contains(active)) {
        event.preventDefault();

        (event.shiftKey ? last : first)?.focus();
      } else if (
        event.shiftKey &&
        (active === first ||
          active === titleRef.current)
      ) {
        event.preventDefault();

        last?.focus();
      } else if (
        !event.shiftKey &&
        active === last
      ) {
        event.preventDefault();

        first?.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleKey,
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKey,
      );
    };
  }, [dialogOpen, dismiss, isOpen, modalRef]);

  /* ==================================================
     Update buffer
     ================================================== */

  function updateBuffer(
    side: Side,
    buffer: BufferDetails | null,
  ) {
    setDraft((current) => ({
      ...current,
      [side]: buffer,
    }));
  }

  /* ==================================================
     Open before or after editor
     ================================================== */

  function openEditor(side: Side) {
    colorOnEditorOpen.current = draftColor;

    setReturnSide(side);

    setDraft({
      ...saved,
      [side]: saved[side] ?? newBuffer(),
    });

    setView("editor");
  }

  /* ==================================================
     Save advanced buffers and colour
     ================================================== */

  function save() {
    const details =
      view === "editor" ? draft : saved;

    setSaved(details);

    setSavedColor(draftColor);

    onSaveAdvanced?.(
      {
        before: details.before?.duration ?? null,
        after: details.after?.duration ?? null,
        color: draftColor,
      },
      details,
    );

    onClose();
  }

  /* ==================================================
     Do not render when closed
     ================================================== */

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  let content: ReactNode;

  /* ==================================================
     First modal — Add a buffer
     ================================================== */

  if (view === "menu") {
    content = (
      <div
        ref={modalRef}
        className={styles.menu}
        role="dialog"
        aria-labelledby={`${id}-menu-title`}
        style={{
          top: position.top,
          left: position.left,
        }}
      >
        {/* Header */}

        <header>
          <h2 id={`${id}-menu-title`}>
            Add a buffer
          </h2>

          <button
            type="button"
            aria-label="Close buffer menu"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        {/* No buffer */}

        <button type="button">
          None
        </button>

        {/* Duration options */}

        {durations.map(({ label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === label}
            onClick={() => onSelect(label)}
          >
            {label}
          </button>
        ))}

        <hr />

        {/* Advanced buffers button */}

        <button
          type="button"
          className={styles.advancedButton}
          aria-labelledby={`${id}-advanced-label`}
          aria-describedby={`${id}-advanced-hint`}
          onClick={() => {
            setDraftColor(
              initialAdvancedBuffers?.color ??
                savedColor,
            );

            setView("manage");
          }}
        >
          <span id={`${id}-advanced-label`}>
            Advanced buffers
          </span>

          <span
            id={`${id}-advanced-hint`}
            className={styles.advancedHint}
          >
            Change title, ETAs, &amp; more
          </span>
        </button>
      </div>
    );
  } else {
    /* ==================================================
       Second modal — Advanced buffers
       ================================================== */

    content = (
      <div
        className={styles.bufferOverlay}
        onMouseDown={(event) => {
          if (
            event.target === event.currentTarget
          ) {
            dismiss();
          }
        }}
      >
        <div
          ref={modalRef}
          data-buffer-ui="dialog"
          data-view={view}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-description`}
        >
          {/* Modal header */}

          <header data-buffer-ui="header">
            <h2
              id={`${id}-title`}
              ref={titleRef}
              tabIndex={-1}
            >
              Manage buffers for &apos;{eventTitle}&apos;
            </h2>

            <button
              type="button"
              data-buffer-ui="close"
              aria-label="Close advanced buffers"
              onClick={dismiss}
            >
              ×
            </button>
          </header>

          {/* Description */}

          <p
            id={`${id}-description`}
            data-buffer-ui="description"
          >
            Set a before or after buffer for your event.
            Your buffer will automatically move when your
            event is moved.
          </p>

          {/* Advanced buffer sections */}

          <div data-buffer-ui="sections">
            {/* ==========================================
                SHARED BUFFER COLOUR PICKER
                ========================================== */}

            <label className={styles.colorField}>
              <span>Color</span>

              <span className={styles.colorControl}>
                {/* Selected colour indicator */}

                <span
                  aria-hidden="true"
                  className={styles.colorSwatch}
                  style={{
                    backgroundColor: draftColor,
                  }}
                />

                {/* Native colour picker */}

                <input
                  type="color"
                  value={draftColor}
                  onChange={(event) =>
                    setDraftColor(
                      event.currentTarget.value,
                    )
                  }
                />
              </span>
            </label>

            {/* ==========================================
                BUFFER BEFORE AND BUFFER AFTER
                ========================================== */}

            {sides.map((side) => {
              const buffer =
                view === "editor"
                  ? draft[side]
                  : saved[side];

              const expanded =
                view === "editor" &&
                buffer !== null;

              return (
                <section
                  key={side}
                  aria-label={`Buffer ${side}`}
                >
                  {/* Section heading */}

                  <div data-buffer-ui="section-header">
                    <h3>Buffer {side}</h3>

                    {expanded && (
                      <button
                        type="button"
                        data-buffer-ui="quiet"
                        aria-label={`Remove buffer ${side}`}
                        onClick={() =>
                          updateBuffer(side, null)
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {/* Expanded buffer editor */}

                  {expanded ? (
                    <BufferFields
                      side={side}
                      buffer={buffer}
                      onChange={(next) =>
                        updateBuffer(side, next)
                      }
                    />
                  ) : (
                    /* Add buffer button */

                    <button
                      type="button"
                      data-buffer-ui="add"
                      data-side={side}
                      aria-label={
                        buffer
                          ? `Edit buffer ${side}: ${buffer.duration}`
                          : `Add buffer ${side}`
                      }
                      onClick={() => {
                        if (view === "editor") {
                          updateBuffer(
                            side,
                            newBuffer(),
                          );
                        } else {
                          openEditor(side);
                        }
                      }}
                    >
                      <span aria-hidden="true">
                        {buffer ? "✎" : "+"}
                      </span>

                      {buffer
                        ? buffer.duration
                        : `Add buffer ${side}`}
                    </button>
                  )}
                </section>
              );
            })}
          </div>

          {/* ==========================================
              FOOTER
              ========================================== */}

          <footer data-buffer-ui="footer">
            <button
              type="button"
              data-buffer-ui="action"
              onClick={dismiss}
            >
              Cancel
            </button>

            <button
              type="button"
              data-buffer-ui="action"
              data-primary
              onClick={save}
            >
              Save
            </button>
          </footer>
        </div>
      </div>
    );
  }

  return createPortal(content, document.body);
}