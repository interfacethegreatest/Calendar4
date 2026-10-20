
"use client";

import React, { useEffect, useRef, useState } from "react";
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

export type AdvancedBuffers = {
  before: BufferOption | null;
  after: BufferOption | null;
};

type BufferSide = keyof AdvancedBuffers;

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

  // Optional advanced buffer properties
  eventTitle?: string;
  initialAdvancedBuffers?: AdvancedBuffers;
  onSaveAdvanced?: (buffers: AdvancedBuffers) => void;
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

const emptyBuffers: AdvancedBuffers = {
  before: null,
  after: null,
};

const AddBufferModal: React.FC<AddBufferModalProps> = ({
  isOpen,
  position,
  modalRef,
  value,
  onSelect,
  onClose,
  eventTitle = "(No title)",
  initialAdvancedBuffers = emptyBuffers,
  onSaveAdvanced,
}) => {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [savedBuffers, setSavedBuffers] =
    useState<AdvancedBuffers>(() => ({
      ...initialAdvancedBuffers,
    }));

  const [draftBuffers, setDraftBuffers] =
    useState<AdvancedBuffers>(() => ({
      ...initialAdvancedBuffers,
    }));

  const [openPicker, setOpenPicker] =
    useState<BufferSide | null>(null);

  const advancedCloseRef = useRef<HTMLButtonElement>(null);

  // Reset modal visibility when the parent closes.
  useEffect(() => {
    if (!isOpen) {
      setAdvancedOpen(false);
      setOpenPicker(null);
    }
  }, [isOpen]);

  // Handle Escape and keyboard focus containment.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();

        if (advancedOpen && openPicker) {
          setOpenPicker(null);
          return;
        }

        setAdvancedOpen(false);
        setOpenPicker(null);
        onClose();
        return;
      }

      if (event.key === "Tab" && advancedOpen) {
        const buttons =
          modalRef.current?.querySelectorAll<HTMLButtonElement>(
            'button:not([disabled])'
          );

        if (!buttons?.length) return;

        const first = buttons[0];
        const last = buttons[buttons.length - 1];

        if (!modalRef.current?.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        } else if (
          event.shiftKey &&
          document.activeElement === first
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === last
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, advancedOpen, openPicker, onClose, modalRef]);

  // Lock background scrolling while the advanced modal is open.
  useEffect(() => {
    if (!isOpen || !advancedOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    advancedCloseRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, advancedOpen]);

  const closeEverything = () => {
    setAdvancedOpen(false);
    setOpenPicker(null);
    onClose();
  };

  const openAdvancedModal = () => {
    setDraftBuffers({ ...savedBuffers });
    setOpenPicker(null);
    setAdvancedOpen(true);
  };

  const selectAdvancedBuffer = (
    side: BufferSide,
    duration: BufferOption | null
  ) => {
    setDraftBuffers((current) => ({
      ...current,
      [side]: duration,
    }));

    setOpenPicker(null);
  };

  const saveAdvancedBuffers = () => {
    const nextBuffers = { ...draftBuffers };

    setSavedBuffers(nextBuffers);
    onSaveAdvanced?.(nextBuffers);

    closeEverything();
  };

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    advancedOpen ? (
      /*
       * ADVANCED BUFFERS MODAL
       * Fixed backdrop and centered dialog.
       */
      <div
        className={styles.advancedOverlay}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            closeEverything();
          }
        }}
      >
        <div
          ref={modalRef}
          className={styles.advancedDialog}
          role="dialog"
          aria-modal="true"
          aria-labelledby="advanced-buffer-title"
          aria-describedby="advanced-buffer-description"
        >
          <div className={styles.advancedDialogHeader}>
            <h2
              id="advanced-buffer-title"
              className={styles.advancedDialogTitle}
            >
              Manage buffers for '{eventTitle}'
            </h2>

            <button
              ref={advancedCloseRef}
              type="button"
              className={styles.advancedCloseButton}
              aria-label="Close advanced buffers"
              onClick={closeEverything}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className={styles.closeIcon}
              >
                <path
                  d="M3.75 3.75 12.25 12.25
                     M12.25 3.75 3.75 12.25"
                />
              </svg>
            </button>
          </div>

          <p
            id="advanced-buffer-description"
            className={styles.advancedDescription}
          >
            Set a before or after buffer for your event.
            Your buffer will automatically move when
            your event is moved.
          </p>

          <div className={styles.advancedBufferSections}>
            {(["before", "after"] as const).map((side) => {
              const selectedDuration = draftBuffers[side];
              const pickerOpen = openPicker === side;

              return (
                <div
                  key={side}
                  className={styles.advancedBufferSection}
                >
                  <div className={styles.advancedBufferLabel}>
                    Buffer {side}
                  </div>

                  <button
                    type="button"
                    className={styles.advancedAddButton}
                    aria-expanded={pickerOpen}
                    aria-label={
                      selectedDuration
                        ? `Change buffer ${side}: ${selectedDuration}`
                        : `Add buffer ${side}`
                    }
                    onClick={() => {
                      setOpenPicker(
                        pickerOpen ? null : side
                      );
                    }}
                  >
                    <span className={styles.advancedPlus}>
                      +
                    </span>

                    <span>
                      {selectedDuration ??
                        `Add buffer ${side}`}
                    </span>
                  </button>

                  {pickerOpen && (
                    <div
                      className={styles.advancedDurationPicker}
                      aria-label={`Buffer ${side} duration`}
                    >
                      <button
                        type="button"
                        className={styles.advancedDurationOption}
                        aria-pressed={
                          selectedDuration === null
                        }
                        onClick={() => {
                          selectAdvancedBuffer(side, null);
                        }}
                      >
                        None
                      </button>

                      {bufferOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={
                            selectedDuration === option
                          }
                          className={`${
                            styles.advancedDurationOption
                          } ${
                            selectedDuration === option
                              ? styles.advancedDurationSelected
                              : ""
                          }`}
                          onClick={() => {
                            selectAdvancedBuffer(side, option);
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className={styles.advancedFooter}>
            <button
              type="button"
              className={styles.advancedCancelButton}
              onClick={closeEverything}
            >
              Cancel
            </button>

            <button
              type="button"
              className={styles.advancedSaveButton}
              onClick={saveAdvancedBuffers}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    ) : (
      /*
       * ORIGINAL ADD BUFFER MODAL
       * Preserves the existing anchored position.
       */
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
                d="M3.75 3.75 12.25 12.25
                   M12.25 3.75 3.75 12.25"
              />
            </svg>
          </button>
        </div>

        <div
          className={styles.optionList}
          aria-label="Buffer duration"
        >
          {/* Original non-functional None button */}
          <button
            type="button"
            className={`${styles.optionButton} ${styles.nonFunctionalButton}`}
            tabIndex={0}
          >
            None
          </button>

          {bufferOptions.map((option) => {
            const selected = value === option;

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
                onClick={() => onSelect(option)}
              >
                {option}
              </button>
            );
          })}
        </div>

        {/* Opens the new centered modal */}
        <button
          type="button"
          className={styles.advancedButton}
          onClick={openAdvancedModal}
        >
          <span className={styles.advancedTitle}>
            Advanced buffers
          </span>

          <span className={styles.advancedSubtitle}>
            Change title, ETAs, &amp; more
          </span>
        </button>
      </div>
    ),
    document.body
  );
};

export default AddBufferModal;
