"use client";

import {
  type CSSProperties,
  useEffect,
  useId,
  useRef,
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

type RepeatUnit =
  | "days"
  | "weeks"
  | "months"
  | "years";

type Weekday =
  | "Sunday"
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday";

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

const repeatUnits: RepeatUnit[] = [
  "days",
  "weeks",
  "months",
  "years",
];

const weekdays: Array<{
  value: Weekday;
  label: string;
}> = [
  {
    value: "Sunday",
    label: "S",
  },
  {
    value: "Monday",
    label: "M",
  },
  {
    value: "Tuesday",
    label: "T",
  },
  {
    value: "Wednesday",
    label: "W",
  },
  {
    value: "Thursday",
    label: "T",
  },
  {
    value: "Friday",
    label: "F",
  },
  {
    value: "Saturday",
    label: "S",
  },
];

const DEFAULT_REPEAT: EventRepeatOption =
  "Does not repeat";

/*
 * Custom repeat content.
 *
 * The repeat unit defaults to "weeks".
 * When weeks is selected, the weekday controls
 * are displayed underneath the first row.
 */
function CustomRepeatPanel() {
  const [repeatInterval, setRepeatInterval] =
    useState(1);

  const [repeatUnit, setRepeatUnit] =
    useState<RepeatUnit>("weeks");

  /*
   * Monday is selected by default to mirror
   * the supplied reference screenshot.
   */
  const [
    selectedWeekdays,
    setSelectedWeekdays,
  ] = useState<Weekday[]>(["Monday"]);

  const [
    isUnitDropdownOpen,
    setIsUnitDropdownOpen,
  ] = useState(false);

  const unitDropdownRef =
    useRef<HTMLDivElement>(null);

  const incrementRepeatInterval = () => {
    setRepeatInterval(
      (current) => current + 1
    );
  };

  const decrementRepeatInterval = () => {
    setRepeatInterval((current) =>
      Math.max(1, current - 1)
    );
  };

  /*
   * Weekday selection supports multiple days.
   *
   * At least one day must remain selected.
   */
  const toggleWeekday = (
    weekday: Weekday
  ) => {
    setSelectedWeekdays((current) => {
      const isSelected =
        current.includes(weekday);

      if (isSelected) {
        if (current.length === 1) {
          return current;
        }

        return current.filter(
          (day) => day !== weekday
        );
      }

      return [...current, weekday];
    });
  };

  /*
   * Close the repeat-unit dropdown when clicking
   * anywhere outside of the dropdown.
   */
  useEffect(() => {
    if (!isUnitDropdownOpen) {
      return;
    }

    const handlePointerDown = (
      event: PointerEvent
    ) => {
      const target = event.target as Node;

      if (
        unitDropdownRef.current &&
        !unitDropdownRef.current.contains(target)
      ) {
        setIsUnitDropdownOpen(false);
      }
    };

    document.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown
      );
    };
  }, [isUnitDropdownOpen]);

  return (
    <div
      className={styles.customRepeatPanel}
      aria-label="Custom repeat settings"
    >
      {/* ==================================================
          Repeat interval row
          ================================================== */}

      <div
        className={styles.customRepeatRow}
      >
        <div
          className={styles.repeatEveryGroup}
        >
          <span
            className={styles.repeatEveryLabel}
          >
            Repeat every
          </span>

          <div
            className={
              styles.repeatNumberControl
            }
            role="spinbutton"
            aria-label="Repeat interval"
            aria-valuemin={1}
            aria-valuenow={repeatInterval}
          >
            <div
              className={
                styles.repeatNumberValue
              }
              aria-live="polite"
            >
              {repeatInterval}
            </div>

            <div
              className={
                styles.repeatNumberButtons
              }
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
                disabled={
                  repeatInterval === 1
                }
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

        {/* ==================================================
            Days / weeks / months / years
            ================================================== */}

        <div
          ref={unitDropdownRef}
          className={
            styles.repeatUnitDropdown
          }
        >
          <button
            type="button"
            className={
              styles.repeatUnitDropdownButton
            }
            onClick={() => {
              setIsUnitDropdownOpen(
                (current) => !current
              );
            }}
            aria-haspopup="listbox"
            aria-expanded={
              isUnitDropdownOpen
            }
            aria-label="Repeat unit"
          >
            <span
              className={
                styles.repeatUnitDropdownValue
              }
            >
              {repeatUnit}
            </span>

            <span
              className={`${
                styles.repeatUnitChevron
              } ${
                isUnitDropdownOpen
                  ? styles.repeatUnitChevronOpen
                  : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {isUnitDropdownOpen && (
            <div
              className={
                styles.repeatUnitDropdownMenu
              }
              role="listbox"
              aria-label="Repeat unit options"
            >
              {repeatUnits.map((unit) => {
                const isSelected =
                  repeatUnit === unit;

                return (
                  <button
                    key={unit}
                    type="button"
                    role="option"
                    aria-selected={
                      isSelected
                    }
                    className={`${
                      styles.repeatUnitDropdownOption
                    } ${
                      isSelected
                        ? styles.repeatUnitDropdownOptionSelected
                        : ""
                    }`}
                    onClick={() => {
                      setRepeatUnit(unit);

                      setIsUnitDropdownOpen(
                        false
                      );
                    }}
                  >
                    {unit}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ==================================================
          Weekly controls
          ================================================== */}

      {repeatUnit === "weeks" && (
        <div
          className={
            styles.repeatWeeklySection
          }
        >
          <span
            className={
              styles.repeatWeeklyLabel
            }
          >
            Repeat on
          </span>

          <div
            className={
              styles.repeatWeekdayButtons
            }
            role="group"
            aria-label="Repeat on weekdays"
          >
            {weekdays.map(
              ({
                value: weekday,
                label,
              }) => {
                const isSelected =
                  selectedWeekdays.includes(
                    weekday
                  );

                return (
                  <button
                    key={weekday}
                    type="button"
                    className={`${
                      styles.repeatWeekdayButton
                    } ${
                      isSelected
                        ? styles.repeatWeekdayButtonSelected
                        : ""
                    }`}
                    aria-label={weekday}
                    aria-pressed={
                      isSelected
                    }
                    onClick={() => {
                      toggleWeekday(weekday);
                    }}
                  >
                    {label}
                  </button>
                );
              }
            )}
          </div>
        </div>
      )}

      {/*
       * Future unit-specific controls can be
       * inserted here for days, months and years.
       */}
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

  const [
    isCustomMode,
    setIsCustomMode,
  ] = useState(false);

  /*
   * Keep the visual selection synchronized with
   * a parent-controlled value.
   */
  useEffect(() => {
    if (value !== undefined) {
      setSelected(value);
    }
  }, [value]);

  /*
   * Reopening the modal starts with the normal
   * repeat-option view.
   */
  useEffect(() => {
    if (!isOpen) {
      setIsCustomMode(false);
    }
  }, [isOpen]);

  /*
   * Escape closes the modal.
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
     * Custom changes only this modal's view.
     *
     * It deliberately does not pass "Custom"
     * through onSelect to the parent.
     */
    if (option === "Custom") {
      setSelected(option);
      setIsCustomMode(true);
      return;
    }

    setSelected(option);
    onSelect?.(option);
  };

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className={
        styles.repeatModalLayer
      }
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
          className={
            styles.repeatModalHeader
          }
        >
          <h2
            id={titleId}
            className={
              styles.repeatModalTitle
            }
          >
            Select Event Repeat
          </h2>

          <button
            type="button"
            className={
              styles.repeatModalClose
            }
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