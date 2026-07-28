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

type DateTimeModalTarget =
  | "start"
  | "end";

type RightSidebarWidgetOneProps = {
  sidebarRef: React.RefObject<
    HTMLElement | null
  >;
};

const DATE_TIME_MODAL_WIDTH = 363;
const DATE_TIME_MODAL_TOP_OFFSET = 97;

const TIME_BUTTON_REVEAL_MS = 260;
const SUPPRESSED_CLICK_RESET_MS = 500;

const scheduleInputFlow: ScheduleInputId[] = [
  "startDate",
  "startTime",
  "endTime",
  "endDate",
];

const initialScheduleInputValues: ScheduleInputValues =
  {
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

  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

const normaliseDateInput = (
  value: string
): string | null => {
  const trimmedValue = value.trim();

  const dateMatch =
    /^(\d{2})[-/:](\d{2})[-/:](\d{2}|\d{4})$/.exec(
      trimmedValue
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

  if (day < 1 || day > 31) {
    return null;
  }

  if (month < 1 || month > 12) {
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
  const trimmedValue = value.trim();

  const timeMatch =
    /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(
      trimmedValue
    );

  if (!timeMatch) {
    return null;
  }

  const rawHours = Number(
    timeMatch[1]
  );

  const minutes = timeMatch[2];

  const period =
    timeMatch[3].toUpperCase();

  if (
    rawHours < 1 ||
    rawHours > 12
  ) {
    return null;
  }

  return `${String(rawHours).padStart(
    2,
    "0"
  )}:${minutes} ${period}`;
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
    endMs === null
  ) {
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
    activeDateTimeModal,
    setActiveDateTimeModal,
  ] = useState<DateTimeModalTarget | null>(
    null
  );

  const dateTimeModalOpen =
    activeDateTimeModal !== null;

  const [
    dateTimeModalPosition,
    setDateTimeModalPosition,
  ] = useState({
    top: 0,
    left: 0,
  });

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

  /*
   * Each modal receives the complete date/time pair for its
   * corresponding row. Selecting a calendar day changes only
   * the date and preserves the existing time value.
   */
  const startModalDateTime = useMemo(() => {
    return getScheduleDateTime(
      scheduleInputValues.startDate,
      scheduleInputValues.startTime
    );
  }, [
    scheduleInputValues.startDate,
    scheduleInputValues.startTime,
  ]);

  const endModalDateTime = useMemo(() => {
    return getScheduleDateTime(
      scheduleInputValues.endDate,
      scheduleInputValues.endTime
    );
  }, [
    scheduleInputValues.endDate,
    scheduleInputValues.endTime,
  ]);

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

  const closeDateTimeModal =
    useCallback(() => {
      setActiveDateTimeModal(null);
    }, []);

  const openDateTimeModal =
    useCallback(
      (target: DateTimeModalTarget) => {
        updateDateTimeModalPosition();
        setActiveDateTimeModal(target);
      },
      [updateDateTimeModalPosition]
    );

  const handleScheduleInputFocus =
    useCallback(
      (inputId: ScheduleInputId) => {
        if (inputId === "startDate") {
          openDateTimeModal("start");
          return;
        }

        if (
          inputId === "endDate" ||
          inputId === "endTime"
        ) {
          openDateTimeModal("end");
          return;
        }

        closeDateTimeModal();
      },
      [
        closeDateTimeModal,
        openDateTimeModal,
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
            const nextValues: ScheduleInputValues =
              {
                ...currentValues,
                [inputId]: formattedDate,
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
      (
        inputId: ScheduleInputId
      ) => {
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
              setTimeButtonsReveal(false);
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

        setAllDay(
          (currentValue) => {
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
              setTimeButtonsReveal(
                false
              );

              if (
                timeButtonsRevealTimeoutRef.current
              ) {
                window.clearTimeout(
                  timeButtonsRevealTimeoutRef.current
                );
              }
            }

            return nextValue;
          }
        );
      },
      [triggerTimeButtonsReveal]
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
        focusScheduleInput(
          nextInputId
        );

        return;
      }

      event.currentTarget.blur();
      closeDateTimeModal();
    }

    if (event.key === "Escape") {
      event.preventDefault();

      setScheduleInputValues(
        lastValidScheduleInputValuesRef.current
      );

      event.currentTarget.blur();
      closeDateTimeModal();
    }
  };

  const handleWidgetPointerDownCapture =
    useCallback(
      (
        event: React.PointerEvent<HTMLDivElement>
      ) => {
        if (!dateTimeModalOpen) {
          return;
        }

        const target = event.target;

        if (
          !(target instanceof Element)
        ) {
          return;
        }

        const clickedModalInput =
          target.closest(
            "[data-modal-target]"
          ) as HTMLInputElement | null;

        const clickedModalTarget =
          clickedModalInput?.dataset
            .modalTarget as
            | DateTimeModalTarget
            | undefined;

        /*
         * Allow focus to keep the current modal open or switch
         * directly between the start and end modal.
         */
        if (clickedModalTarget) {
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

        closeDateTimeModal();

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
        closeDateTimeModal,
        dateTimeModalOpen,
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
    if (!dateTimeModalOpen) {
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
        ) ?? false);

      if (
        clickedInsideWidget ||
        clickedInsideModal
      ) {
        return;
      }

      closeDateTimeModal();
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
    dateTimeModalOpen,
    closeDateTimeModal,
  ]);

  useEffect(() => {
    if (!dateTimeModalOpen) {
      return;
    }

    const handleWindowChange =
      () => {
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
    dateTimeModalOpen,
    updateDateTimeModalPosition,
  ]);

  return (
    <>
      <div
        ref={widgetRef}
        className={`${
          styles.rightSidebarWidgetOne
        } ${
          dateTimeModalOpen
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
            data-modal-target="start"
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
              dateTimeModalOpen &&
              activeDateTimeModal ===
                "start"
                ? styles.widgetActiveDateInput
                : ""
            }`}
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
            }`}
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
            data-modal-target="end"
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
              dateTimeModalOpen &&
              activeDateTimeModal ===
                "end"
                ? styles.widgetActiveDateInput
                : ""
            }`}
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
            data-modal-target="end"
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
              dateTimeModalOpen &&
              activeDateTimeModal ===
                "end"
                ? styles.widgetActiveDateInput
                : ""
            } ${
              allDay
                ? styles.widgetHiddenWhenAllDay
                : ""
            } ${
              timeButtonsReveal
                ? styles.widgetTimeButtonReveal
                : ""
            }`}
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
          activeDateTimeModal === "start"
        }
        position={dateTimeModalPosition}
        modalRef={startDateTimeModalRef}
        startDateTime={startModalDateTime}
        onSelectDate={
          handleStartModalDateSelect
        }
        onClose={closeDateTimeModal}
      />

      <DateTimeWidgetModalEnd
        isOpen={
          activeDateTimeModal === "end"
        }
        position={dateTimeModalPosition}
        modalRef={endDateTimeModalRef}
        endDateTime={endModalDateTime}
        onSelectDate={
          handleEndModalDateSelect
        }
        onClose={closeDateTimeModal}
      />
    </>
  );
};

export default RightSidebarWidgetOne;