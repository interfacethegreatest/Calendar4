"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import styles from "./AddBufferModal.module.css";

export type BufferOption =
  | "15 minutes"
  | "30 minutes"
  | "45 minutes"
  | "1 hour"
  | "1.5 hours"
  | "2 hours"
  | "2.5 hours";

type ModalPosition = {
  top: number;
  left: number;
};

type AddBufferModalProps = {
  isOpen: boolean;
  position: ModalPosition;
  modalRef: React.RefObject<HTMLDivElement | null>;
  value: BufferOption | null;
  onSelect: (value: BufferOption) => void;
  onClose: () => void;
};

const bufferOptions: BufferOption[] = [
  "15 minutes",
  "30 minutes",
  "45 minutes",
  "1 hour",
  "1.5 hours",
  "2 hours",
  "2.5 hours",
];

const AddBufferModal: React.FC<AddBufferModalProps> = ({
  isOpen,
  position,
  modalRef,
  value,
  onSelect,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [isOpen, onClose]);

  if (
    !isOpen ||
    typeof document === "undefined"
  ) {
    return null;
  }

  return createPortal(
    <div
      ref={modalRef}
      className={styles.modal}
      role="dialog"
      aria-modal="false"
      aria-labelledby="add-buffer-modal-title"
      style={{
        top: position.top,
        left: position.left,
      }}
    >
      <div className={styles.header}>
        <h2
          id="add-buffer-modal-title"
          className={styles.title}
        >
          Add a buffer
        </h2>

        <button
          type="button"
          className={styles.closeButton}
          aria-label="Close buffer menu"
          onClick={onClose}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className={styles.closeIcon}
          >
            <path
              d="
                M3.75 3.75
                12.25 12.25
                M12.25 3.75
                3.75 12.25
              "
            />
          </svg>
        </button>
      </div>

      <div
        className={styles.optionList}
        aria-label="Buffer duration"
      >
        {/*
         * Deliberately left without a click
         * function for now.
         */}
        <button
          type="button"
          className={`${styles.optionButton} ${styles.nonFunctionalButton}`}
          tabIndex={0}
        >
          None
        </button>

        {bufferOptions.map((option) => {
          const selected =
            value === option;

          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              className={`${
                styles.optionButton
              } ${
                selected
                  ? styles.selectedOption
                  : ""
              }`}
              onClick={() => {
                onSelect(option);
              }}
            >
              {option}
            </button>
          );
        })}
      </div>

      <div className={styles.divider} />

      {/*
       * Deliberately left without a click
       * function for now.
       */}
      <button
        type="button"
        className={`${styles.advancedButton} ${styles.nonFunctionalButton}`}
        tabIndex={0}
      >
        <span
          className={styles.advancedTitle}
        >
          Advanced buffers
        </span>

        <span
          className={styles.advancedSubtitle}
        >
          Change title, ETAs, &amp; more
        </span>
      </button>
    </div>,
    document.body
  );
};

export default AddBufferModal;