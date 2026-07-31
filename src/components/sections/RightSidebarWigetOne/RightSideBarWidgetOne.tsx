"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import DateTimeWidgetModal from "@/components/modals/DateTimeWidgetModal/DateTimeWidgetModal";
import DateTimeWidgetModalEnd from "@/components/modals/DateTimeWidgetModalEnd/DateTimeWidgetModalEnd";
import StartTimeWidgetModal from "@/components/modals/StartTimeWidgetModal/StartTimeWidgetModal";
import styles from "./RightSidebarWidgetOne.module.css";

type DateButtonId =
  | "startDate"
  | "endDate";

type TimeInputId =
  | "startTime"
  | "endTime";

type ScheduleInputId =
  | DateButtonId
  | TimeInputId;

type ScheduleInputValues = {
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
};

type ScheduleModalTarget =
  | "startDate"
  | "endDate"
  | "startTime";

type ModalPosition = {
  top: number;
  left: number;
};

type RightSidebarWidgetOneProps = {
  sidebarRef: React.RefObject<
    HTMLElement | null
  >;
};

const DATE_TIME_MODAL_WIDTH = 363;
const DATE_TIME_MODAL_TOP_OFFSET = 97;

const START_TIME_MODAL_WIDTH = 88;
const START_TIME_MODAL_HEIGHT = 211;
const START_TIME_MODAL_GAP = 4;
const START_TIME_MODAL_VIEWPORT_PADDING = 8;

const TIME_BUTTON_REVEAL_MS = 260;
const SUPPRESSED_CLICK_RESET_MS = 500;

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

const formatDateForInput = (
  date: Date
): string => {
  const day = String(
    date.getDate()
  ).padStart(2, "0");

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  return `${day}-${month}-${date.getFullYear()}`;
};

const normaliseDateInput = (
  value: string
): string | null => {
  const dateMatch =
    /^(\d{2})[-/:](\d{2})[-/:](\d{2}|\d{4})$/.exec(
      value.trim()
    );

  if (!dateMatch) {
    return null;
  }

  const day = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const rawYear = dateMatch[3];
  const year =
    rawYear.length === 2
      ? Number(`20${rawYear}`)
      : Number(rawYear);

  if (
    day < 1 ||
    day > 31 ||
    month < 1 ||
    month > 12
  ) {
    return null;
  }

  const parsedDate = new Date(
    year,
    month - 1,
    day
  );

  const isRealDate =
    parsedDate.getFullYear() === year &&
    parsedDate.getMonth() === month - 1 &&
    parsedDate.getDate() === day;

  if (!isRealDate) {
    return null;
  }

  return `${String(day).padStart(
    2,
    "0"
  )}-${String(month).padStart(
    2,
    "0"
  )}-${year}`;
};

const normaliseTimeInput = (
  value: string
): string | null => {
  const timeMatch =
    /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(
      value.trim()
    );

  if (!timeMatch) {
    return null;
  }

  const hours = Number(timeMatch[1]);

  if (hours < 1 || hours > 12) {
    return null;
  }

  return `${String(hours).padStart(
    2,
    "0"
  )}:${timeMatch[2]} ${timeMatch[3].toUpperCase()}`;
};

const getDateParts = (
  dateValue: string
) => {
  const dateMatch =
    /^(\d{2})-(\d{2})-(\d{4})$/.exec(
      dateValue
    );

  if (!dateMatch) {
    return null;
  }

  return {
    day: Number(dateMatch[1]),
    month: Number(dateMatch[2]),
    year: Number(dateMatch[3]),
  };
};

const getTimeParts = (
  timeValue: string
) => {
  const timeMatch =
    /^(\d{2}):([0-5]\d)\s(AM|PM)$/.exec(
      timeValue
    );

  if (!timeMatch) {
    return null;
  }

  const displayHours = Number(
    timeMatch[1]
  );
  const minutes = Number(
    timeMatch[2]
  );
  const period = timeMatch[3];

  let hours = displayHours;

  if (
    period === "AM" &&
    displayHours === 12
  ) {
    hours = 0;
  }

  if (
    period === "PM" &&
    displayHours !== 12
  ) {
    hours = displayHours + 12;
  }

  return {
    hours,
    minutes,
  };
};

const getScheduleDateTime = (
  dateValue: string,
  timeValue: string
): Date | null => {
  const dateParts =
    getDateParts(dateValue);
  const timeParts =
    getTimeParts(timeValue);

  if (!dateParts || !timeParts) {
    return null;
  }

  const dateTime = new Date(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    timeParts.hours,
    timeParts.minutes,
    0,
    0
  );

  const isValidDateTime =
    dateTime.getFullYear() ===
      dateParts.year &&
    dateTime.getMonth() ===
      dateParts.month - 1 &&
    dateTime.getDate() ===
      dateParts.day &&
    dateTime.getHours() ===
      timeParts.hours &&
    dateTime.getMinutes() ===
      timeParts.minutes;

  return isValidDateTime
    ? dateTime
    : null;
};

const getScheduleDateTimeMs = (
  dateValue: string,
  timeValue: string
): number | null => {
  const dateTime =
    getScheduleDateTime(
      dateValue,
      timeValue
    );

  return dateTime
    ? dateTime.getTime()
    : null;
};

const keepScheduleRangeValid = (
  values: ScheduleInputValues
): ScheduleInputValues => {
  const startMs =
    getScheduleDateTimeMs(
      values.startDate,
      values.startTime
    );

  const endMs =
    getScheduleDateTimeMs(
      values.endDate,
      values.endTime
    );

  if (
    startMs === null ||
    endMs === null ||
    endMs >= startMs
  ) {
    return values;
  }

  return {
    ...values,
    endDate: values.startDate,
    endTime: values.startTime,
  };
};

const getModalTargetForInput = (
  inputId: ScheduleInputId
): ScheduleModalTarget | null => {
  if (inputId === "startDate") {
    return "startDate";
  }

  if (inputId === "endDate") {
    return "endDate";
  }

  if (inputId === "startTime") {
    return "startTime";
  }

  return null;
};

const RightSidebarWidgetOne: React.FC<
  RightSidebarWidgetOneProps
> = ({ sidebarRef }) => {
  const [allDay, setAllDay] =
    useState(false);

  const [
    timeButtonsReveal,
    setTimeButtonsReveal,
  ] = useState(false);

  const [
    scheduleInputValues,
    setScheduleInputValues,
  ] = useState<ScheduleInputValues>(
    initialScheduleInputValues
  );

  const [
    activeScheduleModal,
    setActiveScheduleModal,
  ] = useState<ScheduleModalTarget | null>(
    null
  );

  const [
    dateTimeModalPosition,
    setDateTimeModalPosition,
  ] = useState<ModalPosition>({
    top: 0,
    left: 0,
  });

  const [
    startTimeModalPosition,
    setStartTimeModalPosition,
  ] = useState<ModalPosition>({
    top: 0,
    left: 0,
  });

  const scheduleModalOpen =
    activeScheduleModal !== null;

  const lastValidScheduleInputValuesRef =
    useRef<ScheduleInputValues>(
      initialScheduleInputValues
    );

  const scheduleInputRefs = useRef<
    Record<
      ScheduleInputId,
      HTMLInputElement | null
    >
  >({
    startDate: null,
    startTime: null,
    endDate: null,
    endTime: null,
  });

  const widgetRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const startDateTimeModalRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const endDateTimeModalRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const startTimeModalRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const timeButtonsRevealTimeoutRef =
    useRef<ReturnType<
      typeof window.setTimeout
    > | null>(null);

  const suppressNextWidgetClickRef =
    useRef(false);

  const suppressNextWidgetClickResetTimeoutRef =
    useRef<ReturnType<
      typeof window.setTimeout
    > | null>(null);

  const startModalDateTime = useMemo(
    () =>
      getScheduleDateTime(
        scheduleInputValues.startDate,
        scheduleInputValues.startTime
      ),
    [
      scheduleInputValues.startDate,
      scheduleInputValues.startTime,
    ]
  );

  const endModalDateTime = useMemo(
    () =>
      getScheduleDateTime(
        scheduleInputValues.endDate,
        scheduleInputValues.endTime
      ),
    [
      scheduleInputValues.endDate,
      scheduleInputValues.endTime,
    ]
  );

  const setScheduleInputRef =
    useCallback(
      (inputId: ScheduleInputId) =>
        (
          element:
            | HTMLInputElement
            | null
        ) => {
          scheduleInputRefs.current[
            inputId
          ] = element;
        },
      []
    );

  const updateDateTimeModalPosition =
    useCallback(() => {
      const sidebarRect =
        sidebarRef.current?.getBoundingClientRect();

      if (!sidebarRect) {
        return;
      }

      setDateTimeModalPosition({
        top:
          sidebarRect.top +
          DATE_TIME_MODAL_TOP_OFFSET,
        left:
          sidebarRect.left -
          DATE_TIME_MODAL_WIDTH,
      });
    }, [sidebarRef]);

  const updateStartTimeModalPosition =
    useCallback(() => {
      const inputRect =
        scheduleInputRefs.current.startTime?.getBoundingClientRect();

      if (!inputRect) {
        return;
      }

      const centredLeft =
        inputRect.left +
        (inputRect.width -
          START_TIME_MODAL_WIDTH) /
          2;

      const maximumLeft = Math.max(
        START_TIME_MODAL_VIEWPORT_PADDING,
        window.innerWidth -
          START_TIME_MODAL_WIDTH -
          START_TIME_MODAL_VIEWPORT_PADDING
      );

      const left = Math.min(
        Math.max(
          centredLeft,
          START_TIME_MODAL_VIEWPORT_PADDING
        ),
        maximumLeft
      );

      const topBelow =
        inputRect.bottom +
        START_TIME_MODAL_GAP;

      const fitsBelow =
        topBelow +
          START_TIME_MODAL_HEIGHT <=
        window.innerHeight -
          START_TIME_MODAL_VIEWPORT_PADDING;

      const top = fitsBelow
        ? topBelow
        : Math.max(
            START_TIME_MODAL_VIEWPORT_PADDING,
            inputRect.top -
              START_TIME_MODAL_GAP -
              START_TIME_MODAL_HEIGHT
          );

      setStartTimeModalPosition({
        top,
        left,
      });
    }, []);

  const closeScheduleModal =
    useCallback(() => {
      setActiveScheduleModal(null);
    }, []);

  const openScheduleModal =
    useCallback(
      (target: ScheduleModalTarget) => {
        if (target === "startTime") {
          updateStartTimeModalPosition();
        } else {
          updateDateTimeModalPosition();
        }

        setActiveScheduleModal(target);
      },
      [
        updateDateTimeModalPosition,
        updateStartTimeModalPosition,
      ]
    );

  const handleScheduleInputFocus =
    useCallback(
      (inputId: ScheduleInputId) => {
        const target =
          getModalTargetForInput(
            inputId
          );

        if (target) {
          openScheduleModal(target);
          return;
        }

        closeScheduleModal();
      },
      [
        closeScheduleModal,
        openScheduleModal,
      ]
    );

  /*
   * When any modal is already open, clicking a date or the start-time
   * input closes the current modal without immediately opening another.
   * This preserves the close-first behaviour used by the date modals.
   */
  const handleScheduleInputPointerDown =
    useCallback(
      (
        event: React.PointerEvent<HTMLInputElement>,
        inputId: ScheduleInputId
      ) => {
        const target =
          getModalTargetForInput(
            inputId
          );

        if (scheduleModalOpen) {
          closeScheduleModal();

          if (!target) {
            return;
          }

          event.preventDefault();
          event.stopPropagation();

          const activeElement =
            document.activeElement;

          if (
            activeElement instanceof
            HTMLElement
          ) {
            activeElement.blur();
          }

          return;
        }

        if (target) {
          openScheduleModal(target);
        }
      },
      [
        closeScheduleModal,
        openScheduleModal,
        scheduleModalOpen,
      ]
    );

  const applyModalDateSelection =
    useCallback(
      (
        inputId: DateButtonId,
        selectedDate: Date
      ) => {
        const formattedDate =
          formatDateForInput(
            selectedDate
          );

        setScheduleInputValues(
          (currentValues) => {
            const rangeCheckedValues =
              keepScheduleRangeValid({
                ...currentValues,
                [inputId]: formattedDate,
              });

            lastValidScheduleInputValuesRef.current =
              rangeCheckedValues;

            return rangeCheckedValues;
          }
        );
      },
      []
    );

  const handleStartModalDateSelect =
    useCallback(
      (selectedDate: Date) => {
        applyModalDateSelection(
          "startDate",
          selectedDate
        );
      },
      [applyModalDateSelection]
    );

  const handleEndModalDateSelect =
    useCallback(
      (selectedDate: Date) => {
        applyModalDateSelection(
          "endDate",
          selectedDate
        );
      },
      [applyModalDateSelection]
    );

  const handleStartTimeSelect =
    useCallback(
      (selectedTime: string) => {
        const normalisedTime =
          normaliseTimeInput(
            selectedTime
          );

        if (!normalisedTime) {
          return;
        }

        setScheduleInputValues(
          (currentValues) => {
            const rangeCheckedValues =
              keepScheduleRangeValid({
                ...currentValues,
                startTime:
                  normalisedTime,
              });

            lastValidScheduleInputValuesRef.current =
              rangeCheckedValues;

            return rangeCheckedValues;
          }
        );

        closeScheduleModal();
      },
      [closeScheduleModal]
    );

  const getNextScheduleInputId =
    useCallback(
      (
        inputId: ScheduleInputId
      ): ScheduleInputId | null => {
        const currentIndex =
          scheduleInputFlow.indexOf(
            inputId
          );

        for (
          let nextIndex =
            currentIndex + 1;
          nextIndex <
          scheduleInputFlow.length;
          nextIndex += 1
        ) {
          const nextInputId =
            scheduleInputFlow[
              nextIndex
            ];

          if (
            allDay &&
            (nextInputId ===
              "startTime" ||
              nextInputId ===
                "endTime")
          ) {
            continue;
          }

          return nextInputId;
        }

        return null;
      },
      [allDay]
    );

  const focusScheduleInput =
    useCallback(
      (inputId: ScheduleInputId) => {
        window.requestAnimationFrame(
          () => {
            const nextInput =
              scheduleInputRefs.current[
                inputId
              ];

            if (!nextInput) {
              return;
            }

            nextInput.focus();
            nextInput.select();
          }
        );
      },
      []
    );

  const triggerTimeButtonsReveal =
    useCallback(() => {
      setTimeButtonsReveal(false);

      window.requestAnimationFrame(
        () => {
          setTimeButtonsReveal(true);

          if (
            timeButtonsRevealTimeoutRef.current
          ) {
            window.clearTimeout(
              timeButtonsRevealTimeoutRef.current
            );
          }

          timeButtonsRevealTimeoutRef.current =
            window.setTimeout(() => {
              setTimeButtonsReveal(
                false
              );
            }, TIME_BUTTON_REVEAL_MS);
        }
      );
    }, []);

  const handleAllDayToggle =
    useCallback(
      (
        event: React.MouseEvent<HTMLButtonElement>
      ) => {
        event.stopPropagation();

        setAllDay((currentValue) => {
          const nextValue =
            !currentValue;

          if (
            currentValue &&
            !nextValue
          ) {
            triggerTimeButtonsReveal();
          }

          if (
            !currentValue &&
            nextValue
          ) {
            setTimeButtonsReveal(false);
            closeScheduleModal();

            if (
              timeButtonsRevealTimeoutRef.current
            ) {
              window.clearTimeout(
                timeButtonsRevealTimeoutRef.current
              );
            }
          }

          return nextValue;
        });
      },
      [
        closeScheduleModal,
        triggerTimeButtonsReveal,
      ]
    );

  const updateScheduleInputValue = (
    inputId: ScheduleInputId,
    value: string
  ) => {
    setScheduleInputValues(
      (currentValues) => ({
        ...currentValues,
        [inputId]: value,
      })
    );
  };

  const commitScheduleInputValue = (
    inputId: ScheduleInputId,
    value: string
  ) => {
    const normalisedValue =
      inputId === "startDate" ||
      inputId === "endDate"
        ? normaliseDateInput(value)
        : normaliseTimeInput(value);

    setScheduleInputValues(
      (currentValues) => {
        const nextValues =
          normalisedValue
            ? {
                ...currentValues,
                [inputId]:
                  normalisedValue,
              }
            : {
                ...currentValues,
                [inputId]:
                  lastValidScheduleInputValuesRef
                    .current[inputId],
              };

        const rangeCheckedValues =
          keepScheduleRangeValid(
            nextValues
          );

        lastValidScheduleInputValuesRef.current =
          rangeCheckedValues;

        return rangeCheckedValues;
      }
    );
  };

  const handleScheduleInputKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
    inputId: ScheduleInputId
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();

      commitScheduleInputValue(
        inputId,
        event.currentTarget.value
      );

      const nextInputId =
        getNextScheduleInputId(
          inputId
        );

      if (nextInputId) {
        closeScheduleModal();
        focusScheduleInput(
          nextInputId
        );
        return;
      }

      event.currentTarget.blur();
      closeScheduleModal();
    }

    if (event.key === "Escape") {
      event.preventDefault();

      setScheduleInputValues(
        lastValidScheduleInputValuesRef.current
      );

      event.currentTarget.blur();
      closeScheduleModal();
    }
  };

  const handleWidgetPointerDownCapture =
    useCallback(
      (
        event: React.PointerEvent<HTMLDivElement>
      ) => {
        if (!scheduleModalOpen) {
          return;
        }

        const target = event.target;

        if (
          !(target instanceof Element)
        ) {
          return;
        }

        const clickedScheduleInput =
          target.closest(
            "[data-schedule-input-id]"
          );

        if (clickedScheduleInput) {
          return;
        }

        suppressNextWidgetClickRef.current =
          true;

        if (
          suppressNextWidgetClickResetTimeoutRef.current
        ) {
          window.clearTimeout(
            suppressNextWidgetClickResetTimeoutRef.current
          );
        }

        suppressNextWidgetClickResetTimeoutRef.current =
          window.setTimeout(() => {
            suppressNextWidgetClickRef.current =
              false;

            suppressNextWidgetClickResetTimeoutRef.current =
              null;
          }, SUPPRESSED_CLICK_RESET_MS);

        event.preventDefault();
        event.stopPropagation();

        closeScheduleModal();

        const activeElement =
          document.activeElement;

        if (
          activeElement instanceof
          HTMLElement
        ) {
          activeElement.blur();
        }
      },
      [
        closeScheduleModal,
        scheduleModalOpen,
      ]
    );

  const handleWidgetClickCapture =
    useCallback(
      (
        event: React.MouseEvent<HTMLDivElement>
      ) => {
        if (
          !suppressNextWidgetClickRef.current
        ) {
          return;
        }

        suppressNextWidgetClickRef.current =
          false;

        if (
          suppressNextWidgetClickResetTimeoutRef.current
        ) {
          window.clearTimeout(
            suppressNextWidgetClickResetTimeoutRef.current
          );

          suppressNextWidgetClickResetTimeoutRef.current =
            null;
        }

        event.preventDefault();
        event.stopPropagation();
      },
      []
    );

  useEffect(() => {
    return () => {
      if (
        timeButtonsRevealTimeoutRef.current
      ) {
        window.clearTimeout(
          timeButtonsRevealTimeoutRef.current
        );
      }

      if (
        suppressNextWidgetClickResetTimeoutRef.current
      ) {
        window.clearTimeout(
          suppressNextWidgetClickResetTimeoutRef.current
        );
      }
    };
  }, []);

  useEffect(() => {
    if (!scheduleModalOpen) {
      return;
    }

    const handleDocumentPointerDown = (
      event: PointerEvent
    ) => {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      const clickedInsideWidget =
        widgetRef.current?.contains(
          target
        ) ?? false;

      const clickedInsideModal =
        (startDateTimeModalRef.current?.contains(
          target
        ) ?? false) ||
        (endDateTimeModalRef.current?.contains(
          target
        ) ?? false) ||
        (startTimeModalRef.current?.contains(
          target
        ) ?? false);

      if (
        clickedInsideWidget ||
        clickedInsideModal
      ) {
        return;
      }

      closeScheduleModal();
    };

    document.addEventListener(
      "pointerdown",
      handleDocumentPointerDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleDocumentPointerDown
      );
    };
  }, [
    closeScheduleModal,
    scheduleModalOpen,
  ]);

  useEffect(() => {
    if (!scheduleModalOpen) {
      return;
    }

    const handleWindowChange = () => {
      if (
        activeScheduleModal ===
        "startTime"
      ) {
        updateStartTimeModalPosition();
        return;
      }

      updateDateTimeModalPosition();
    };

    window.addEventListener(
      "resize",
      handleWindowChange
    );

    window.addEventListener(
      "scroll",
      handleWindowChange,
      true
    );

    return () => {
      window.removeEventListener(
        "resize",
        handleWindowChange
      );

      window.removeEventListener(
        "scroll",
        handleWindowChange,
        true
      );
    };
  }, [
    activeScheduleModal,
    scheduleModalOpen,
    updateDateTimeModalPosition,
    updateStartTimeModalPosition,
  ]);

  return (
    <>
      <div
        ref={widgetRef}
        className={`${
          styles.rightSidebarWidgetOne
        } ${
          scheduleModalOpen
            ? styles.rightSidebarWidgetModalOpen
            : ""
        }`}
        onPointerDownCapture={
          handleWidgetPointerDownCapture
        }
        onClickCapture={
          handleWidgetClickCapture
        }
      >
        <div
          className={
            styles.widgetScheduleGrid
          }
        >
          <input
            ref={setScheduleInputRef(
              "startDate"
            )}
            data-schedule-input-id="startDate"
            type="text"
            inputMode="numeric"
            aria-label="Start date"
            value={
              scheduleInputValues.startDate
            }
            className={`${
              styles.widgetDateButton
            } ${
              styles.widgetTopRowItem
            } ${
              activeScheduleModal ===
              "startDate"
                ? styles.widgetActiveDateInput
                : ""
            }`}
            onPointerDown={(event) => {
              handleScheduleInputPointerDown(
                event,
                "startDate"
              );
            }}
            onFocus={() => {
              handleScheduleInputFocus(
                "startDate"
              );
            }}
            onChange={(event) => {
              updateScheduleInputValue(
                "startDate",
                event.target.value
              );
            }}
            onBlur={(event) => {
              commitScheduleInputValue(
                "startDate",
                event.currentTarget.value
              );
            }}
            onKeyDown={(event) => {
              handleScheduleInputKeyDown(
                event,
                "startDate"
              );
            }}
          />

          <input
            ref={setScheduleInputRef(
              "startTime"
            )}
            type="text"
            inputMode="text"
            aria-label="Start time"
            aria-haspopup="listbox"
            aria-expanded={
              activeScheduleModal ===
              "startTime"
            }
            data-schedule-input-id="startTime"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            value={
              scheduleInputValues.startTime
            }
            className={`${
              styles.widgetTimeButton
            } ${
              styles.widgetTopRowItem
            } ${
              allDay
                ? styles.widgetHiddenWhenAllDay
                : ""
            } ${
              timeButtonsReveal
                ? styles.widgetTimeButtonReveal
                : ""
            } ${
              activeScheduleModal ===
              "startTime"
                ? styles.widgetActiveTimeInput
                : ""
            }`}
            onPointerDown={(event) => {
              handleScheduleInputPointerDown(
                event,
                "startTime"
              );
            }}
            onFocus={() => {
              handleScheduleInputFocus(
                "startTime"
              );
            }}
            onChange={(event) => {
              updateScheduleInputValue(
                "startTime",
                event.target.value
              );
            }}
            onBlur={(event) => {
              commitScheduleInputValue(
                "startTime",
                event.currentTarget.value
              );
            }}
            onKeyDown={(event) => {
              handleScheduleInputKeyDown(
                event,
                "startTime"
              );
            }}
          />

          <button
            type="button"
            className={`${
              styles.widgetAllDayToggle
            } ${
              allDay
                ? styles.widgetAllDayToggleActive
                : ""
            }`}
            aria-label="All day toggle"
            aria-pressed={allDay}
            onClick={handleAllDayToggle}
          >
            <span />
          </button>

          <div
            className={
              styles.widgetAllDayText
            }
          >
            All day?
          </div>

          <input
            ref={setScheduleInputRef(
              "endDate"
            )}
            data-schedule-input-id="endDate"
            type="text"
            inputMode="numeric"
            aria-label="End date"
            value={
              scheduleInputValues.endDate
            }
            className={`${
              styles.widgetDateButton
            } ${
              styles.widgetBottomRowItem
            } ${
              activeScheduleModal ===
              "endDate"
                ? styles.widgetActiveDateInput
                : ""
            }`}
            onPointerDown={(event) => {
              handleScheduleInputPointerDown(
                event,
                "endDate"
              );
            }}
            onFocus={() => {
              handleScheduleInputFocus(
                "endDate"
              );
            }}
            onChange={(event) => {
              updateScheduleInputValue(
                "endDate",
                event.target.value
              );
            }}
            onBlur={(event) => {
              commitScheduleInputValue(
                "endDate",
                event.currentTarget.value
              );
            }}
            onKeyDown={(event) => {
              handleScheduleInputKeyDown(
                event,
                "endDate"
              );
            }}
          />

          <input
            ref={setScheduleInputRef(
              "endTime"
            )}
            type="text"
            inputMode="text"
            aria-label="End time"
            data-schedule-input-id="endTime"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            value={
              scheduleInputValues.endTime
            }
            className={`${
              styles.widgetTimeButton
            } ${
              styles.widgetBottomRowItem
            } ${
              allDay
                ? styles.widgetHiddenWhenAllDay
                : ""
            } ${
              timeButtonsReveal
                ? styles.widgetTimeButtonReveal
                : ""
            }`}
            onPointerDown={(event) => {
              handleScheduleInputPointerDown(
                event,
                "endTime"
              );
            }}
            onFocus={() => {
              handleScheduleInputFocus(
                "endTime"
              );
            }}
            onChange={(event) => {
              updateScheduleInputValue(
                "endTime",
                event.target.value
              );
            }}
            onBlur={(event) => {
              commitScheduleInputValue(
                "endTime",
                event.currentTarget.value
              );
            }}
            onKeyDown={(event) => {
              handleScheduleInputKeyDown(
                event,
                "endTime"
              );
            }}
          />

          <button
            type="button"
            className={`${
              styles.widgetFooterButton
            } ${
              styles.widgetFooterRepeat
            }`}
          >
            Does not repeat
          </button>

          <button
            type="button"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            className={`${
              styles.widgetFooterButton
            } ${
              styles.widgetFooterZone
            } ${
              allDay
                ? styles.widgetHiddenWhenAllDay
                : ""
            }`}
          >
            Time zone
          </button>

          <button
            type="button"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            className={`${
              styles.widgetFooterButton
            } ${
              styles.widgetFooterBuffer
            } ${
              allDay
                ? styles.widgetHiddenWhenAllDay
                : ""
            }`}
          >
            Add a buffer
          </button>
        </div>
      </div>

      <DateTimeWidgetModal
        isOpen={
          activeScheduleModal ===
          "startDate"
        }
        position={dateTimeModalPosition}
        modalRef={startDateTimeModalRef}
        startDateTime={startModalDateTime}
        onSelectDate={
          handleStartModalDateSelect
        }
        onClose={closeScheduleModal}
      />

      <DateTimeWidgetModalEnd
        isOpen={
          activeScheduleModal ===
          "endDate"
        }
        position={dateTimeModalPosition}
        modalRef={endDateTimeModalRef}
        endDateTime={endModalDateTime}
        onSelectDate={
          handleEndModalDateSelect
        }
        onClose={closeScheduleModal}
      />

      <StartTimeWidgetModal
        isOpen={
          activeScheduleModal ===
          "startTime"
        }
        position={startTimeModalPosition}
        modalRef={startTimeModalRef}
        selectedTime={
          scheduleInputValues.startTime
        }
        onSelectTime={
          handleStartTimeSelect
        }
        onClose={closeScheduleModal}
      />
    </>
  );
};

export default RightSidebarWidgetOne;