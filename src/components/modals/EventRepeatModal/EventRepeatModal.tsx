"use client";

import {
  type CSSProperties,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import DateTimeWidgetModal from "../EventRepeatModalDateTimeWidgetModal/EventRepeatModalDateTimeWidgetModal";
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

type RepeatEndMode =
  | "never"
  | "on";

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
  onSelect?: (
    value: EventRepeatOption
  ) => void;
  value?: EventRepeatOption;
};

type CustomRepeatPanelProps = {
  repeatEndMode: RepeatEndMode;
  repeatEndDate: Date;
  onRepeatEndModeChange: (
    mode: RepeatEndMode
  ) => void;
  onOpenEndDateCalendar: () => void;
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

const createDefaultEndDate = () => {
  return new Date(
    2026,
    10,
    10
  );
};

const getOrdinalSuffix = (
  day: number
): string => {
  const lastTwoDigits = day % 100;

  if (
    lastTwoDigits >= 11 &&
    lastTwoDigits <= 13
  ) {
    return "th";
  }

  switch (day % 10) {
    case 1:
      return "st";

    case 2:
      return "nd";

    case 3:
      return "rd";

    default:
      return "th";
  }
};

const formatRepeatEndDate = (
  date: Date
): string => {
  const month = date.toLocaleDateString(
    "en-US",
    {
      month: "long",
    }
  );

  const day = date.getDate();

  return `${month} ${day}${getOrdinalSuffix(
    day
  )}, ${date.getFullYear()}`;
};


/* ==================================================
   Custom repeat content
   ================================================== */

function CustomRepeatPanel({
  repeatEndMode,
  repeatEndDate,
  onRepeatEndModeChange,
  onOpenEndDateCalendar,
}: CustomRepeatPanelProps) {
  const [
    repeatInterval,
    setRepeatInterval,
  ] = useState(1);

  const [
    repeatUnit,
    setRepeatUnit,
  ] = useState<RepeatUnit>("weeks");

  const [
    selectedWeekdays,
    setSelectedWeekdays,
  ] = useState<Weekday[]>([
    "Monday",
  ]);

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
      Math.max(
        1,
        current - 1
      )
    );
  };

  const toggleWeekday = (
    weekday: Weekday
  ) => {
    setSelectedWeekdays((current) => {
      const isSelected =
        current.includes(weekday);

      if (isSelected) {
        /*
         * Always retain at least one
         * selected weekday.
         */
        if (current.length === 1) {
          return current;
        }

        return current.filter(
          (day) => day !== weekday
        );
      }

      return [
        ...current,
        weekday,
      ];
    });
  };

  /*
   * Close the unit dropdown whenever
   * the user clicks outside of it.
   */
  useEffect(() => {
    if (!isUnitDropdownOpen) {
      return;
    }

    const handlePointerDown = (
      event: PointerEvent
    ) => {
      const target =
        event.target as Node;

      if (
        unitDropdownRef.current &&
        !unitDropdownRef.current.contains(
          target
        )
      ) {
        setIsUnitDropdownOpen(
          false
        );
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
      className={
        styles.customRepeatPanel
      }
      aria-label="Custom repeat settings"
    >
      {/* ============================================
          Repeat every
          ============================================ */}

      <div
        className={
          styles.customRepeatRow
        }
      >
        <div
          className={
            styles.repeatEveryGroup
          }
        >
          <span
            className={
              styles.repeatEveryLabel
            }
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
            aria-valuenow={
              repeatInterval
            }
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

        {/* ==========================================
            Repeat unit
            ========================================== */}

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
              {repeatUnits.map(
                (unit) => {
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
                        setRepeatUnit(
                          unit
                        );

                        setIsUnitDropdownOpen(
                          false
                        );
                      }}
                    >
                      {unit}
                    </button>
                  );
                }
              )}
            </div>
          )}
        </div>
      </div>

      {/* ============================================
          Weeks
          ============================================ */}

      {repeatUnit === "weeks" && (
        <>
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
                      aria-label={
                        weekday
                      }
                      aria-pressed={
                        isSelected
                      }
                      onClick={() => {
                        toggleWeekday(
                          weekday
                        );
                      }}
                    >
                      {label}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* ========================================
              Ends
              ======================================== */}

          <div
            className={
              styles.repeatEndsSection
            }
          >
            <span
              className={
                styles.repeatEndsLabel
              }
            >
              Ends
            </span>

            <div
              className={
                styles.repeatEndsOptions
              }
              role="radiogroup"
              aria-label="Repeat end"
            >
              {/* Never */}

              <div
                className={
                  styles.repeatEndsRow
                }
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={
                    repeatEndMode ===
                    "never"
                  }
                  className={
                    styles.repeatEndChoice
                  }
                  onClick={() => {
                    onRepeatEndModeChange(
                      "never"
                    );
                  }}
                >
                  <span
                    className={`${
                      styles.repeatEndRadio
                    } ${
                      repeatEndMode ===
                      "never"
                        ? styles.repeatEndRadioSelected
                        : ""
                    }`}
                    aria-hidden="true"
                  />

                  <span
                    className={
                      styles.repeatEndChoiceLabel
                    }
                  >
                    Never
                  </span>
                </button>
              </div>

              {/* On */}

              <div
                className={
                  styles.repeatEndsRow
                }
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={
                    repeatEndMode ===
                    "on"
                  }
                  className={
                    styles.repeatEndChoice
                  }
                  onClick={() => {
                    onRepeatEndModeChange(
                      "on"
                    );
                  }}
                >
                  <span
                    className={`${
                      styles.repeatEndRadio
                    } ${
                      repeatEndMode ===
                      "on"
                        ? styles.repeatEndRadioSelected
                        : ""
                    }`}
                    aria-hidden="true"
                  />

                  <span
                    className={
                      styles.repeatEndChoiceLabel
                    }
                  >
                    On
                  </span>
                </button>

                {/* ==================================
                    End-date calendar button

                    This remains clickable whether
                    Never or On is selected.
                    ================================== */}

                <button
                  type="button"
                  className={`${
                    styles.repeatEndDateButton
                  } ${
                    repeatEndMode === "on"
                      ? styles.repeatEndDateButtonActive
                      : styles.repeatEndDateButtonInactive
                  }`}
                  onClick={
                    onOpenEndDateCalendar
                  }
                  aria-label={`Select repeat end date. Current date ${formatRepeatEndDate(
                    repeatEndDate
                  )}`}
                >
                  {formatRepeatEndDate(
                    repeatEndDate
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}


/* ==================================================
   Event repeat modal
   ================================================== */

export default function EventRepeatModal({
  isOpen,
  position,
  onClose,
  onSelect,
  value,
}: EventRepeatModalProps) {
  const titleId = useId();

  const endDateModalRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const [
    selected,
    setSelected,
  ] = useState<EventRepeatOption>(
    value ?? DEFAULT_REPEAT
  );

  const [
    isCustomMode,
    setIsCustomMode,
  ] = useState(false);

  /*
   * Controls the secondary calendar.
   */
  const [
    isEndDateModalOpen,
    setIsEndDateModalOpen,
  ] = useState(false);

  /*
   * Becomes true when the calendar X button is used.
   * While true, this component renders nothing immediately,
   * so the hidden primary modal cannot briefly reappear while
   * the parent processes onClose().
   */
  const [
    isClosingAll,
    setIsClosingAll,
  ] = useState(false);

  /*
   * "Never" is the default end mode.
   */
  const [
    repeatEndMode,
    setRepeatEndMode,
  ] = useState<RepeatEndMode>(
    "never"
  );

  /*
   * The date button begins with the
   * existing November 10th, 2026 value.
   */
  const [
    repeatEndDate,
    setRepeatEndDate,
  ] = useState<Date>(
    createDefaultEndDate
  );

  useEffect(() => {
    if (value !== undefined) {
      setSelected(value);
    }
  }, [value]);

  /*
   * Reset transient Custom state whenever
   * the complete repeat modal is closed.
   */
  useEffect(() => {
    if (!isOpen) {
      setIsCustomMode(false);

      setIsEndDateModalOpen(
        false
      );

      setIsClosingAll(
        false
      );

      setRepeatEndMode(
        "never"
      );

      setRepeatEndDate(
        createDefaultEndDate()
      );
    }
  }, [isOpen]);

  /*
   * The primary repeat modal must not
   * handle Escape while the calendar
   * modal is active.
   */
  useEffect(() => {
    if (
      !isOpen ||
      isEndDateModalOpen
    ) {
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
  }, [
    isOpen,
    isEndDateModalOpen,
    onClose,
  ]);

  if (
    !isOpen ||
    isClosingAll
  ) {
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
    if (option === "Custom") {
      setSelected(option);

      setIsCustomMode(true);

      return;
    }

    setSelected(option);

    onSelect?.(option);
  };

  /*
   * Open the end-date calendar.
   *
   * The primary modal remains mounted,
   * preserving all Custom state. The native
   * hidden attribute makes it invisible and
   * unusable while the calendar is open.
   */
  const handleOpenEndDateCalendar =
    () => {
      setIsEndDateModalOpen(true);
    };

  /*
   * Closing the calendar without choosing
   * a date simply restores the primary modal.
   */
  const handleCloseEndDateCalendar =
    () => {
      setIsEndDateModalOpen(false);
    };

  /*
   * Close the complete repeat flow from the
   * calendar X button.
   *
   * isClosingAll removes both portals immediately
   * before the parent-controlled isOpen value has
   * necessarily finished updating.
   */
  const handleCloseEntireRepeatFlow =
    () => {
      setIsClosingAll(true);
      setIsEndDateModalOpen(false);
      onClose();
    };

  /*
   * Selecting a date:
   *
   * 1. Updates the displayed date.
   * 2. Automatically changes Ends to On.
   * 3. Closes the calendar.
   * 4. Restores the primary repeat modal.
   */
  const handleSelectEndDate = (
    date: Date
  ) => {
    setRepeatEndDate(
      new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
      )
    );

    setRepeatEndMode("on");

    setIsEndDateModalOpen(false);
  };

  if (
    typeof document === "undefined"
  ) {
    return null;
  }

  const primaryModal =
    createPortal(
      <div
        className={styles.repeatModalLayer}
        hidden={isEndDateModalOpen}
        aria-hidden={
          isEndDateModalOpen
            ? true
            : undefined
        }
        onPointerDown={onClose}
        role="presentation"
      >
        <div
          className={`${
            styles.repeatModal
          } ${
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
            <CustomRepeatPanel
              repeatEndMode={
                repeatEndMode
              }
              repeatEndDate={
                repeatEndDate
              }
              onRepeatEndModeChange={
                setRepeatEndMode
              }
              onOpenEndDateCalendar={
                handleOpenEndDateCalendar
              }
            />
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
                        handleSelect(
                          option
                        );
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

  return (
    <>
      {primaryModal}

      <DateTimeWidgetModal
        isOpen={
          isEndDateModalOpen
        }
        position={position}
        modalRef={
          endDateModalRef
        }
        startDateTime={
          repeatEndDate
        }
        title="Select Event Repeat"
        ariaLabel="Select repeat end date"
        onClose={
          handleCloseEndDateCalendar
        }
        onCloseAll={
          handleCloseEntireRepeatFlow
        }
        onSelectDate={
          handleSelectEndDate
        }
      />
    </>
  );
}