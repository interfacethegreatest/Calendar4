"use client";

import {
  type CSSProperties,
  useEffect,
  useId,
  useState,
} from "react";
import { createPortal } from "react-dom";
import styles from "./EventRepeatModal.module.css";

export type EventRepeatOption =
  | "Does not repeat"
  | "Every day"
  | "Every week on Monday"
  | "Every month on the 2nd Monday"
  | "Every August on the 10th"
  | "Every weekday (Monday to Friday)"
  | "Custom";

type ModalPosition = {
  top: number;
  left: number;
};

type RepeatModalStyle = CSSProperties & {
  "--repeat-modal-top": string;
  "--repeat-modal-left": string;
};

type EventRepeatModalProps = {
  isOpen: boolean;
  position: ModalPosition;
  onClose: () => void;
  onSelect?: (value: EventRepeatOption) => void;
  value?: EventRepeatOption;
};

const repeatOptions: EventRepeatOption[] = [
  "Does not repeat",
  "Every day",
  "Every week on Monday",
  "Every month on the 2nd Monday",
  "Every August on the 10th",
  "Every weekday (Monday to Friday)",
  "Custom",
];

const DEFAULT_REPEAT: EventRepeatOption =
  "Does not repeat";

/*
 * Custom repeat content.
 *
 * The custom controls are placed inside a horizontal row.
 * Additional widgets can be added to the right of the
 * repeat incrementor later.
 */
function CustomRepeatPanel() {
  const [repeatInterval, setRepeatInterval] =
    useState(1);

  const incrementRepeatInterval = () => {
    setRepeatInterval((current) => current + 1);
  };

  const decrementRepeatInterval = () => {
    setRepeatInterval((current) =>
      Math.max(1, current - 1)
    );
  };

  return (
    <div
      className={styles.customRepeatPanel}
      aria-label="Custom repeat settings"
    >
      <div className={styles.customRepeatRow}>
        {/*
         * First widget group.
         *
         * Future widgets can be inserted directly
         * underneath this group inside customRepeatRow.
         */}
        <div className={styles.repeatEveryGroup}>
          <span
            className={styles.repeatEveryLabel}
          >
            Repeat every
          </span>

          <div
            className={styles.repeatNumberControl}
            role="spinbutton"
            aria-label="Repeat interval"
            aria-valuemin={1}
            aria-valuenow={repeatInterval}
          >
            <div
              className={styles.repeatNumberValue}
              aria-live="polite"
            >
              {repeatInterval}
            </div>

            <div
              className={styles.repeatNumberButtons}
            >
              <button
                type="button"
                className={
                  styles.repeatNumberButton
                }
                onClick={
                  incrementRepeatInterval
                }
                aria-label="Increase repeat interval"
              >
                <span
                  className={
                    styles.repeatNumberArrowUp
                  }
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                className={
                  styles.repeatNumberButton
                }
                onClick={
                  decrementRepeatInterval
                }
                disabled={repeatInterval === 1}
                aria-label="Decrease repeat interval"
              >
                <span
                  className={
                    styles.repeatNumberArrowDown
                  }
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>

        {/*
         * Add future widgets here.
         *
         * Example:
         *
         * <div className={styles.customRepeatWidget}>
         *   ...
         * </div>
         */}
      </div>
    </div>
  );
}

export default function EventRepeatModal({
  isOpen,
  position,
  onClose,
  onSelect,
  value,
}: EventRepeatModalProps) {
  const titleId = useId();

  const [selected, setSelected] =
    useState<EventRepeatOption>(
      value ?? DEFAULT_REPEAT
    );

  /*
   * Determines whether the normal repeat options
   * or the custom repeat panel is displayed.
   */
  const [isCustomMode, setIsCustomMode] =
    useState(false);

  /*
   * Keep the visual selection in sync when the parent
   * controls the current repeat value.
   */
  useEffect(() => {
    if (value !== undefined) {
      setSelected(value);
    }
  }, [value]);

  /*
   * Reset custom mode whenever the modal closes.
   *
   * Reopening the modal shows the normal
   * repeat options again.
   */
  useEffect(() => {
    if (!isOpen) {
      setIsCustomMode(false);
    }
  }, [isOpen]);

  /*
   * Escape closes the modal without changing the
   * currently selected repeat value.
   */
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const modalStyle: RepeatModalStyle = {
    "--repeat-modal-top":
      `${position.top}px`,
    "--repeat-modal-left":
      `${position.left}px`,
  };

  const handleSelect = (
    option: EventRepeatOption
  ) => {
    /*
     * Custom switches to the custom controls
     * without passing "Custom" to the parent.
     */
    if (option === "Custom") {
      setSelected(option);
      setIsCustomMode(true);
      return;
    }

    /*
     * Normal options continue to update
     * the parent normally.
     */
    setSelected(option);
    onSelect?.(option);
  };

  /*
   * Rendering through document.body keeps
   * position: fixed relative to the viewport.
   */
  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className={styles.repeatModalLayer}
      onPointerDown={onClose}
      role="presentation"
    >
      <div
        className={`${styles.repeatModal} ${
          isCustomMode
            ? styles.repeatModalCustom
            : ""
        }`}
        style={modalStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onPointerDown={(event) => {
          event.stopPropagation();
        }}
      >
        <div
          className={styles.repeatModalHeader}
        >
          <h2
            id={titleId}
            className={styles.repeatModalTitle}
          >
            Select Event Repeat
          </h2>

          <button
            type="button"
            className={styles.repeatModalClose}
            onClick={onClose}
            aria-label="Close repeat selection"
          >
            <span aria-hidden="true">
              ×
            </span>
          </button>
        </div>

        {isCustomMode ? (
          <CustomRepeatPanel />
        ) : (
          <div
            className={
              styles.repeatModalOptions
            }
            role="listbox"
            aria-label="Event repeat options"
          >
            {repeatOptions.map(
              (option) => {
                const isSelected =
                  selected === option;

                return (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={
                      isSelected
                    }
                    className={`${
                      styles.repeatOption
                    } ${
                      isSelected
                        ? styles.repeatOptionSelected
                        : ""
                    }`}
                    onClick={() => {
                      handleSelect(option);
                    }}
                  >
                    {option}
                  </button>
                );
              }
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}