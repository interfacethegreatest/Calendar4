import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./style.module.css";
import { VscSmiley } from "react-icons/vsc";

type RightSidebarProps = {
  onClose: () => void;
};

type DateButtonId = "startDate" | "endDate";
type TimeInputId = "startTime" | "endTime";
type ScheduleInputId = DateButtonId | TimeInputId;

type ScheduleInputValues = {
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
};

const rotatingPlaceholders = [
  "Try: team lunch at noon for 45mins",
  "Try: Coffee at tomorrow at 3pm",
  "Try: Offsite at blue bottle at 3pm for an hour",
  "Launch sync with John at 5pm pt",
  "Launch review at 4pm pt over zoom",
  "Try: 1:1 with John over zoom",
  "",
];

const PLACEHOLDER_DURATION_MS = 5200;
const ADD_TEXT_FLASH_MS = 420;
const ADD_TEXT_UPDATE_DELAY_MS = 220;

const DATE_TIME_MODAL_WIDTH = 363;
const DATE_TIME_MODAL_TOP_OFFSET = 112;

const TIME_BUTTON_REVEAL_MS = 260;

const scheduleInputFlow: ScheduleInputId[] = [
  "startDate",
  "startTime",
  "endTime",
  "endDate",
];

const initialScheduleInputValues: ScheduleInputValues = {
  startDate: "23-05-2026",
  startTime: "06:30 AM",
  endDate: "23-05-2026",
  endTime: "12:00 PM",
};

const normaliseDateInput = (value: string) => {
  const trimmedValue = value.trim();

  const dateMatch = /^(\d{2})[-/:](\d{2})[-/:](\d{2}|\d{4})$/.exec(
    trimmedValue
  );

  if (!dateMatch) return null;

  const day = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const rawYear = dateMatch[3];

  const year = rawYear.length === 2 ? Number(`20${rawYear}`) : Number(rawYear);

  if (day < 1 || day > 31) return null;
  if (month < 1 || month > 12) return null;

  const parsedDate = new Date(year, month - 1, day);

  const isRealDate =
    parsedDate.getFullYear() === year &&
    parsedDate.getMonth() === month - 1 &&
    parsedDate.getDate() === day;

  if (!isRealDate) return null;

  return `${String(day).padStart(2, "0")}-${String(month).padStart(
    2,
    "0"
  )}-${year}`;
};

const normaliseTimeInput = (value: string) => {
  const trimmedValue = value.trim();

  const timeMatch = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(trimmedValue);

  if (!timeMatch) return null;

  const rawHours = Number(timeMatch[1]);
  const minutes = timeMatch[2];
  const period = timeMatch[3].toUpperCase();

  if (rawHours < 1 || rawHours > 12) return null;

  return `${String(rawHours).padStart(2, "0")}:${minutes} ${period}`;
};

const getDateParts = (dateValue: string) => {
  const dateMatch = /^(\d{2})-(\d{2})-(\d{4})$/.exec(dateValue);

  if (!dateMatch) return null;

  return {
    day: Number(dateMatch[1]),
    month: Number(dateMatch[2]),
    year: Number(dateMatch[3]),
  };
};

const getTimeParts = (timeValue: string) => {
  const timeMatch = /^(\d{2}):([0-5]\d)\s(AM|PM)$/.exec(timeValue);

  if (!timeMatch) return null;

  const displayHours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  const period = timeMatch[3];

  let hours = displayHours;

  if (period === "AM" && displayHours === 12) {
    hours = 0;
  }

  if (period === "PM" && displayHours !== 12) {
    hours = displayHours + 12;
  }

  return {
    hours,
    minutes,
  };
};

const getScheduleDateTimeMs = (dateValue: string, timeValue: string) => {
  const dateParts = getDateParts(dateValue);
  const timeParts = getTimeParts(timeValue);

  if (!dateParts || !timeParts) return null;

  return new Date(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    timeParts.hours,
    timeParts.minutes,
    0,
    0
  ).getTime();
};

const keepScheduleRangeValid = (
  values: ScheduleInputValues
): ScheduleInputValues => {
  const startMs = getScheduleDateTimeMs(values.startDate, values.startTime);
  const endMs = getScheduleDateTimeMs(values.endDate, values.endTime);

  if (startMs === null || endMs === null) {
    return values;
  }

  if (endMs < startMs) {
    return {
      ...values,
      endDate: values.startDate,
      endTime: values.startTime,
    };
  }

  return values;
};

const RightSidebar: React.FC<RightSidebarProps> = ({ onClose }) => {
  const [textBoxClicked, setTextBoxClicked] = useState(true);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");

  const [addTextValue, setAddTextValue] = useState("");
  const [addTextFocused, setAddTextFocused] = useState(false);
  const [addTextFlash, setAddTextFlash] = useState(false);

  const [allDay, setAllDay] = useState(false);
  const [timeButtonsReveal, setTimeButtonsReveal] = useState(false);

  const [scheduleInputValues, setScheduleInputValues] =
    useState<ScheduleInputValues>(initialScheduleInputValues);

  const lastValidScheduleInputValuesRef = useRef<ScheduleInputValues>(
    initialScheduleInputValues
  );

  const scheduleInputRefs = useRef<
    Record<ScheduleInputId, HTMLInputElement | null>
  >({
    startDate: null,
    startTime: null,
    endTime: null,
    endDate: null,
  });

  const [dateTimeModalOpen, setDateTimeModalOpen] = useState(false);
  const [activeDateButtonId, setActiveDateButtonId] =
    useState<DateButtonId | null>(null);

  const [dateTimeModalPosition, setDateTimeModalPosition] = useState({
    top: 0,
    left: 0,
  });

  const rightSidebarRef = useRef<HTMLElement | null>(null);
  const dateTimeWidgetRef = useRef<HTMLDivElement | null>(null);
  const dateTimeModalRef = useRef<HTMLDivElement | null>(null);

  const addTextFlashTimeoutRef = useRef<ReturnType<
    typeof window.setTimeout
  > | null>(null);

  const addTextUpdateDelayRef = useRef<ReturnType<
    typeof window.setTimeout
  > | null>(null);

  const timeButtonsRevealTimeoutRef = useRef<ReturnType<
    typeof window.setTimeout
  > | null>(null);

  const currentPlaceholder = rotatingPlaceholders[placeholderIndex];

  const setScheduleInputRef = useCallback(
    (inputId: ScheduleInputId) => (element: HTMLInputElement | null) => {
      scheduleInputRefs.current[inputId] = element;
    },
    []
  );

  const updateDateTimeModalPosition = useCallback(() => {
    const sidebarRect = rightSidebarRef.current?.getBoundingClientRect();

    if (!sidebarRect) return;

    setDateTimeModalPosition({
      top: sidebarRect.top + DATE_TIME_MODAL_TOP_OFFSET,
      left: sidebarRect.left - DATE_TIME_MODAL_WIDTH,
    });
  }, []);

  const closeDateTimeModal = useCallback(() => {
    setDateTimeModalOpen(false);
    setActiveDateButtonId(null);
  }, []);

  const openDateTimeModalForDateInput = useCallback(
    (dateButtonId: DateButtonId) => {
      updateDateTimeModalPosition();
      setActiveDateButtonId(dateButtonId);
      setDateTimeModalOpen(true);
    },
    [updateDateTimeModalPosition]
  );

  const handleScheduleInputFocus = useCallback(
    (inputId: ScheduleInputId) => {
      if (inputId === "startDate" || inputId === "endDate") {
        openDateTimeModalForDateInput(inputId);
        return;
      }

      closeDateTimeModal();
    },
    [closeDateTimeModal, openDateTimeModalForDateInput]
  );

  const getNextScheduleInputId = useCallback(
    (inputId: ScheduleInputId) => {
      const currentIndex = scheduleInputFlow.indexOf(inputId);

      for (
        let nextIndex = currentIndex + 1;
        nextIndex < scheduleInputFlow.length;
        nextIndex += 1
      ) {
        const nextInputId = scheduleInputFlow[nextIndex];

        if (allDay && (nextInputId === "startTime" || nextInputId === "endTime")) {
          continue;
        }

        return nextInputId;
      }

      return null;
    },
    [allDay]
  );

  const focusScheduleInput = useCallback((inputId: ScheduleInputId) => {
    window.requestAnimationFrame(() => {
      const nextInput = scheduleInputRefs.current[inputId];

      if (!nextInput) return;

      nextInput.focus();
      nextInput.select();
    });
  }, []);

  const triggerTimeButtonsReveal = useCallback(() => {
    setTimeButtonsReveal(false);

    window.requestAnimationFrame(() => {
      setTimeButtonsReveal(true);

      if (timeButtonsRevealTimeoutRef.current) {
        window.clearTimeout(timeButtonsRevealTimeoutRef.current);
      }

      timeButtonsRevealTimeoutRef.current = window.setTimeout(() => {
        setTimeButtonsReveal(false);
      }, TIME_BUTTON_REVEAL_MS);
    });
  }, []);

  const handleAllDayToggle = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();

      setAllDay((currentValue) => {
        const nextValue = !currentValue;

        if (currentValue && !nextValue) {
          triggerTimeButtonsReveal();
        }

        if (!currentValue && nextValue) {
          setTimeButtonsReveal(false);

          if (timeButtonsRevealTimeoutRef.current) {
            window.clearTimeout(timeButtonsRevealTimeoutRef.current);
          }
        }

        return nextValue;
      });
    },
    [triggerTimeButtonsReveal]
  );

  const updateScheduleInputValue = (
    inputId: ScheduleInputId,
    value: string
  ) => {
    setScheduleInputValues((currentValues) => ({
      ...currentValues,
      [inputId]: value,
    }));
  };

  const commitScheduleInputValue = (
    inputId: ScheduleInputId,
    value: string
  ) => {
    const normalisedValue =
      inputId === "startDate" || inputId === "endDate"
        ? normaliseDateInput(value)
        : normaliseTimeInput(value);

    setScheduleInputValues((currentValues) => {
      const nextValues = normalisedValue
        ? {
            ...currentValues,
            [inputId]: normalisedValue,
          }
        : {
            ...currentValues,
            [inputId]: lastValidScheduleInputValuesRef.current[inputId],
          };

      const rangeCheckedValues = keepScheduleRangeValid(nextValues);

      lastValidScheduleInputValuesRef.current = rangeCheckedValues;

      return rangeCheckedValues;
    });
  };

  const handleScheduleInputKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
    inputId: ScheduleInputId
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();

      commitScheduleInputValue(inputId, event.currentTarget.value);

      const nextInputId = getNextScheduleInputId(inputId);

      if (nextInputId) {
        focusScheduleInput(nextInputId);
        return;
      }

      event.currentTarget.blur();
      closeDateTimeModal();
    }

    if (event.key === "Escape") {
      event.preventDefault();

      setScheduleInputValues(lastValidScheduleInputValuesRef.current);

      event.currentTarget.blur();
      closeDateTimeModal();
    }
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      setPlaceholderIndex((currentIndex) => {
        return (currentIndex + 1) % rotatingPlaceholders.length;
      });
    }, PLACEHOLDER_DURATION_MS);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (addTextFlashTimeoutRef.current) {
        window.clearTimeout(addTextFlashTimeoutRef.current);
      }

      if (addTextUpdateDelayRef.current) {
        window.clearTimeout(addTextUpdateDelayRef.current);
      }

      if (timeButtonsRevealTimeoutRef.current) {
        window.clearTimeout(timeButtonsRevealTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!dateTimeModalOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;

      const clickedInsideWidget =
        dateTimeWidgetRef.current?.contains(target) ?? false;

      const clickedInsideModal =
        dateTimeModalRef.current?.contains(target) ?? false;

      if (clickedInsideWidget || clickedInsideModal) {
        return;
      }

      closeDateTimeModal();
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [dateTimeModalOpen, closeDateTimeModal]);

  useEffect(() => {
    if (!dateTimeModalOpen) return;

    const handleWindowChange = () => {
      updateDateTimeModalPosition();
    };

    window.addEventListener("resize", handleWindowChange);
    window.addEventListener("scroll", handleWindowChange, true);

    return () => {
      window.removeEventListener("resize", handleWindowChange);
      window.removeEventListener("scroll", handleWindowChange, true);
    };
  }, [dateTimeModalOpen, updateDateTimeModalPosition]);

  const flashAddTextBox = () => {
    setAddTextFlash(false);

    window.requestAnimationFrame(() => {
      setAddTextFlash(true);

      if (addTextFlashTimeoutRef.current) {
        window.clearTimeout(addTextFlashTimeoutRef.current);
      }

      addTextFlashTimeoutRef.current = window.setTimeout(() => {
        setAddTextFlash(false);
      }, ADD_TEXT_FLASH_MS);
    });
  };

  const handleTopTextBoxChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const nextValue = event.target.value;

    setInputValue(nextValue);

    if (addTextUpdateDelayRef.current) {
      window.clearTimeout(addTextUpdateDelayRef.current);
    }

    addTextUpdateDelayRef.current = window.setTimeout(() => {
      setAddTextValue(nextValue);
      flashAddTextBox();
    }, ADD_TEXT_UPDATE_DELAY_MS);
  };

  return (
    <aside ref={rightSidebarRef} className={styles.rightSidebar}>
      <div
        className={`${styles.rightSidebarBanner} ${
          textBoxClicked ? styles.rightSidebarBannerActive : ""
        }`}
      >
        <input
          type="text"
          className={styles.rightSidebarTextBox}
          value={inputValue}
          autoFocus
          onChange={handleTopTextBoxChange}
          onClick={() => setTextBoxClicked(true)}
          onFocus={() => setTextBoxClicked(true)}
        />

        {!inputValue && currentPlaceholder && (
          <span
            key={placeholderIndex}
            className={styles.rightSidebarPlaceholder}
          >
            {currentPlaceholder}
          </span>
        )}

        <button
          type="button"
          className={styles.closeRightSidebarButton}
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
        >
          ×
        </button>
      </div>

      <div className={styles.rightSidebarBannerTwo}>
        <div className={styles.rightSidebarBannerTwoBookmark} />

        <VscSmiley className={styles.smiley} size={19} />

        <div className={styles.rightSidebarAddTextWrapper}>
          <input
            type="text"
            value={addTextValue}
            placeholder="Add title"
            className={`${styles.rightSidebarAddTextBox} ${
              addTextFlash ? styles.rightSidebarAddTextBoxFlash : ""
            }`}
            onChange={(event) => setAddTextValue(event.target.value)}
            onClick={() => setAddTextFocused(true)}
            onFocus={() => setAddTextFocused(true)}
            onBlur={() => setAddTextFocused(false)}
          />

          <div
            className={`${styles.rightSidebarAddTextUnderline} ${
              addTextFocused || addTextFlash
                ? styles.rightSidebarAddTextUnderlineActive
                : ""
            }`}
          />
        </div>
      </div>

      <div ref={dateTimeWidgetRef} className={styles.rightSidebarWidgetOne}>
        <div className={styles.widgetScheduleGrid}>
          <input
            ref={setScheduleInputRef("startDate")}
            type="text"
            inputMode="numeric"
            aria-label="Start date"
            value={scheduleInputValues.startDate}
            className={`${styles.widgetDateButton} ${styles.widgetTopRowItem}`}
            onFocus={() => handleScheduleInputFocus("startDate")}
            onChange={(event) =>
              updateScheduleInputValue("startDate", event.target.value)
            }
            onBlur={(event) =>
              commitScheduleInputValue("startDate", event.currentTarget.value)
            }
            onKeyDown={(event) =>
              handleScheduleInputKeyDown(event, "startDate")
            }
          />

          <input
            ref={setScheduleInputRef("startTime")}
            type="text"
            inputMode="text"
            aria-label="Start time"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            value={scheduleInputValues.startTime}
            className={`${styles.widgetTimeButton} ${styles.widgetTopRowItem} ${
              allDay ? styles.widgetHiddenWhenAllDay : ""
            } ${timeButtonsReveal ? styles.widgetTimeButtonReveal : ""}`}
            onFocus={() => handleScheduleInputFocus("startTime")}
            onChange={(event) =>
              updateScheduleInputValue("startTime", event.target.value)
            }
            onBlur={(event) =>
              commitScheduleInputValue("startTime", event.currentTarget.value)
            }
            onKeyDown={(event) =>
              handleScheduleInputKeyDown(event, "startTime")
            }
          />

          <button
            type="button"
            className={`${styles.widgetAllDayToggle} ${
              allDay ? styles.widgetAllDayToggleActive : ""
            }`}
            aria-label="All day toggle"
            aria-pressed={allDay}
            onClick={handleAllDayToggle}
          >
            <span />
          </button>

          <div className={styles.widgetAllDayText}>All day?</div>

          <input
            ref={setScheduleInputRef("endDate")}
            type="text"
            inputMode="numeric"
            aria-label="End date"
            value={scheduleInputValues.endDate}
            className={`${styles.widgetDateButton} ${styles.widgetBottomRowItem}`}
            onFocus={() => handleScheduleInputFocus("endDate")}
            onChange={(event) =>
              updateScheduleInputValue("endDate", event.target.value)
            }
            onBlur={(event) =>
              commitScheduleInputValue("endDate", event.currentTarget.value)
            }
            onKeyDown={(event) => handleScheduleInputKeyDown(event, "endDate")}
          />

          <input
            ref={setScheduleInputRef("endTime")}
            type="text"
            inputMode="text"
            aria-label="End time"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            value={scheduleInputValues.endTime}
            className={`${styles.widgetTimeButton} ${styles.widgetBottomRowItem} ${
              allDay ? styles.widgetHiddenWhenAllDay : ""
            } ${timeButtonsReveal ? styles.widgetTimeButtonReveal : ""}`}
            onFocus={() => handleScheduleInputFocus("endTime")}
            onChange={(event) =>
              updateScheduleInputValue("endTime", event.target.value)
            }
            onBlur={(event) =>
              commitScheduleInputValue("endTime", event.currentTarget.value)
            }
            onKeyDown={(event) => handleScheduleInputKeyDown(event, "endTime")}
          />

          <button
            type="button"
            className={`${styles.widgetFooterButton} ${styles.widgetFooterRepeat}`}
          >
            Does not repeat
          </button>

          <button
            type="button"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            className={`${styles.widgetFooterButton} ${styles.widgetFooterZone} ${
              allDay ? styles.widgetHiddenWhenAllDay : ""
            }`}
          >
            Time zone
          </button>

          <button
            type="button"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            className={`${styles.widgetFooterButton} ${styles.widgetFooterBuffer} ${
              allDay ? styles.widgetHiddenWhenAllDay : ""
            }`}
          >
            Add a buffer
          </button>
        </div>
      </div>

      {dateTimeModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dateTimeModalRef}
            className={styles.dateTimeWidgetModal}
            style={{
              top: `${dateTimeModalPosition.top}px`,
              left: `${dateTimeModalPosition.left}px`,
            }}
            role="dialog"
            aria-modal="false"
          />,
          document.body
        )}
    </aside>
  );
};

export default RightSidebar;