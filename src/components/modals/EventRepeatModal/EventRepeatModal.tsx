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

const DEFAULT_REPEAT: EventRepeatOption = "Does not repeat";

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
   * Keep the visual selection in sync when the parent
   * controls the current repeat value.
   */
  useEffect(() => {
    if (value !== undefined) {
      setSelected(value);
    }
  }, [value]);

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
    setSelected(option);
    onSelect?.(option);
  };

  /*
   * Rendering through document.body is intentional.
   * It keeps position: fixed relative to the viewport even
   * if the sidebar has overflow, transforms, or its own
   * stacking context.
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
        className={styles.repeatModal}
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
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div
          className={styles.repeatModalOptions}
          role="listbox"
          aria-label="Event repeat options"
        >
          {repeatOptions.map((option) => {
            const isSelected =
              selected === option;

            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`${styles.repeatOption} ${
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
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}