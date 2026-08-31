"use client";

import React, {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  MdOutlineChevronLeft,
  MdOutlineChevronRight,
} from "react-icons/md";
import styles from "./EventRepeatModalDateTimeWidgetModal.module.css";

type DateTimeModalPosition = {
  top: number;
  left: number;
};

type DateTimeWidgetModalProps = {
  isOpen: boolean;
  position: DateTimeModalPosition;
  modalRef: React.Ref<HTMLDivElement>;
  startDateTime: Date | null;

  /*
   * Closes only the calendar layer and restores
   * the primary EventRepeatModal. This is used
   * after a successful date selection and by Escape.
   */
  onClose: () => void;

  /*
   * Full-close action used only by the calendar X button.
   * It closes both this calendar and the parent
   * EventRepeatModal instead of restoring the parent.
   */
  onCloseAll: () => void;

  /*
   * Called after selecting a date from
   * the currently displayed month.
   */
  onSelectDate?: (
    date: Date
  ) => void;

  /*
   * Optional overrides.
   *
   * Existing callers continue to receive
   * "Select Start Date" by default.
   */
  title?: string;
  ariaLabel?: string;

  children?: ReactNode;
};

const DAY_NAMES = [
  "S",
  "M",
  "T",
  "W",
  "T",
  "F",
  "S",
] as const;

const FULL_DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const abbreviatedMonthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const getFirstDayOfMonth = (
  date: Date
) => {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    1
  );
};

const isSameDay = (
  firstDate: Date,
  secondDate: Date
) => {
  return (
    firstDate.getFullYear() ===
      secondDate.getFullYear() &&
    firstDate.getMonth() ===
      secondDate.getMonth() &&
    firstDate.getDate() ===
      secondDate.getDate()
  );
};

const isDateInMonth = (
  date: Date,
  monthDate: Date
) => {
  return (
    date.getFullYear() ===
      monthDate.getFullYear() &&
    date.getMonth() ===
      monthDate.getMonth()
  );
};

const DateTimeWidgetModal: React.FC<
  DateTimeWidgetModalProps
> = ({
  isOpen,
  position,
  modalRef,
  startDateTime,
  onClose,
  onCloseAll,
  onSelectDate,
  title = "Select Start Date",
  ariaLabel = "Select start date",
  children,
}) => {
  const [
    selectedDateTime,
    setSelectedDateTime,
  ] = useState<Date | null>(() => {
    return startDateTime
      ? new Date(
          startDateTime.getTime()
        )
      : null;
  });

  const [
    displayedMonth,
    setDisplayedMonth,
  ] = useState<Date>(() => {
    const initialDate =
      startDateTime ??
      new Date();

    return getFirstDayOfMonth(
      initialDate
    );
  });

  /*
   * Synchronise the calendar with the
   * incoming date whenever it changes.
   */
  useEffect(() => {
    if (!startDateTime) {
      return;
    }

    const nextSelectedDateTime =
      new Date(
        startDateTime.getTime()
      );

    setSelectedDateTime(
      nextSelectedDateTime
    );

    setDisplayedMonth(
      getFirstDayOfMonth(
        nextSelectedDateTime
      )
    );
  }, [startDateTime]);

  /*
   * Escape closes this calendar.
   *
   * The EventRepeatModal suppresses its own
   * Escape handling while this is open.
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
  }, [
    isOpen,
    onClose,
  ]);

  /*
   * Fixed six-row calendar grid.
   */
  const {
    calendarDays,
    today,
  } = useMemo(() => {
    const year =
      displayedMonth.getFullYear();

    const month =
      displayedMonth.getMonth();

    const monthStart =
      new Date(
        year,
        month,
        1
      );

    const firstDayIndex =
      monthStart.getDay();

    const gridStart =
      new Date(
        year,
        month,
        1 - firstDayIndex
      );

    const calendarDays =
      Array.from(
        {
          length: 42,
        },
        (_, dayIndex) => {
          return new Date(
            gridStart.getFullYear(),
            gridStart.getMonth(),
            gridStart.getDate() +
              dayIndex
          );
        }
      );

    return {
      calendarDays,
      today: new Date(),
    };
  }, [displayedMonth]);

  const onPrev = (
    event:
      React.MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault();
    event.stopPropagation();

    setDisplayedMonth(
      (currentMonth) => {
        return new Date(
          currentMonth.getFullYear(),
          currentMonth.getMonth() -
            1,
          1
        );
      }
    );
  };

  const onNext = (
    event:
      React.MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault();
    event.stopPropagation();

    setDisplayedMonth(
      (currentMonth) => {
        return new Date(
          currentMonth.getFullYear(),
          currentMonth.getMonth() +
            1,
          1
        );
      }
    );
  };

  const handleSelectDate =
    useCallback(
      (date: Date) => {
        const belongsToDisplayedMonth =
          isDateInMonth(
            date,
            displayedMonth
          );

        /*
         * Outside-month cells navigate
         * to their month instead of selecting.
         */
        if (
          !belongsToDisplayedMonth
        ) {
          setDisplayedMonth(
            getFirstDayOfMonth(
              date
            )
          );

          return;
        }

        /*
         * Preserve any existing time
         * while replacing the date.
         */
        const nextSelectedDate =
          selectedDateTime
            ? new Date(
                selectedDateTime.getTime()
              )
            : startDateTime
              ? new Date(
                  startDateTime.getTime()
                )
              : new Date();

        nextSelectedDate.setFullYear(
          date.getFullYear(),
          date.getMonth(),
          date.getDate()
        );

        setSelectedDateTime(
          nextSelectedDate
        );

        onSelectDate?.(
          new Date(
            nextSelectedDate.getTime()
          )
        );

        /*
         * Selecting a valid calendar date
         * immediately closes the calendar.
         */
        onClose();
      },
      [
        displayedMonth,
        onClose,
        onSelectDate,
        selectedDateTime,
        startDateTime,
      ]
    );

  if (
    !isOpen ||
    typeof document ===
      "undefined"
  ) {
    return null;
  }

  const calendarTitle = `${
    abbreviatedMonthNames[
      displayedMonth.getMonth()
    ]
  } ${displayedMonth.getFullYear()}`;

  const selectedDateLabel =
    selectedDateTime
      ? selectedDateTime.toLocaleDateString(
          "en-GB",
          {
            day: "numeric",
            month: "long",
            year: "numeric",
          }
        )
      : undefined;

  return createPortal(
    <div
      ref={modalRef}
      className={
        styles.dateTimeWidgetModal
      }
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      data-selected-date={
        selectedDateLabel
      }
    >
      <div
        className={
          styles.dateTimeWidgetModalHeader
        }
      >
        <h5>
          {title}
        </h5>

        <button
          type="button"
          className={
            styles.closeRightSidebarButton
          }
          aria-label="Close repeat date selection"
          onClick={(event) => {
            event.stopPropagation();

            /*
             * X is intentionally different from Escape:
             * X closes the complete repeat flow, while
             * Escape uses onClose and restores the primary
             * EventRepeatModal.
             */
            onCloseAll();
          }}
        >
          ×
        </button>
      </div>

      <div
        className={
          styles.dateTimeWidgetModalCalendarTitle
        }
        aria-live="polite"
      >
        <h5>
          {calendarTitle}
        </h5>

        <div
          className={
            styles.calendarNavigation
          }
        >
          <button
            type="button"
            className={
              styles.calendarNavigationButton
            }
            aria-label="Previous month"
            onClick={onPrev}
          >
            <MdOutlineChevronLeft
              className={
                styles.arrow
              }
              size={19}
            />
          </button>

          <button
            type="button"
            className={
              styles.calendarNavigationButton
            }
            aria-label="Next month"
            onClick={onNext}
          >
            <MdOutlineChevronRight
              className={
                styles.arrow
              }
              size={19}
            />
          </button>
        </div>
      </div>

      <div
        className={
          styles.calendar
        }
        role="grid"
        aria-label={
          calendarTitle
        }
      >
        <div
          className={
            styles.calendarDayNames
          }
          role="row"
        >
          {DAY_NAMES.map(
            (
              dayName,
              index
            ) => (
              <div
                key={`${dayName}-${index}`}
                className={
                  styles.calendarDayName
                }
                role="columnheader"
                aria-label={
                  FULL_DAY_NAMES[
                    index
                  ]
                }
              >
                {dayName}
              </div>
            )
          )}
        </div>

        <div
          className={
            styles.calendarDays
          }
          role="rowgroup"
        >
          {calendarDays.map(
            (
              date,
              index
            ) => {
              const
                isInDisplayedMonth =
                  isDateInMonth(
                    date,
                    displayedMonth
                  );

              const
                dateIsToday =
                  isSameDay(
                    date,
                    today
                  );

              const
                dateIsSelected =
                  selectedDateTime !==
                    null &&
                  isSameDay(
                    date,
                    selectedDateTime
                  );

              const
                dayButtonClasses =
                  [
                    styles.calendarDayButton,

                    !isInDisplayedMonth
                      ? styles.calendarDayOutsideMonth
                      : "",

                    dateIsSelected
                      ? styles.calendarDaySelected
                      : "",

                    dateIsToday
                      ? styles.calendarDayToday
                      : "",

                    dateIsToday &&
                    dateIsSelected
                      ? styles.calendarDayTodaySelected
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

              return (
                <button
                  key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${index}`}
                  type="button"
                  className={
                    dayButtonClasses
                  }
                  onClick={(
                    event
                  ) => {
                    event.preventDefault();
                    event.stopPropagation();

                    handleSelectDate(
                      date
                    );
                  }}
                  aria-label={date.toLocaleDateString(
                    "en-GB",
                    {
                      weekday:
                        "long",
                      day:
                        "numeric",
                      month:
                        "long",
                      year:
                        "numeric",
                    }
                  )}
                  aria-current={
                    dateIsToday
                      ? "date"
                      : undefined
                  }
                  aria-pressed={
                    dateIsSelected
                  }
                  role="gridcell"
                >
                  <span>
                    {date.getDate()}
                  </span>
                </button>
              );
            }
          )}
        </div>
      </div>

      {children}
    </div>,
    document.body
  );
};

export default DateTimeWidgetModal;