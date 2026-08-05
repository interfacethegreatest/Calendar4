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
import styles from "./DateTimeWidgetModalEnd.module.css";

type DateTimeModalPosition = {
  top: number;
  left: number;
};

type DateTimeWidgetModalEndProps = {
  isOpen: boolean;
  position: DateTimeModalPosition;
  modalRef: React.Ref<HTMLDivElement>;
  endDateTime: Date | null;

  /*
   * Changes the selected date to AliceBlue with black text.
   * RightSidebarWidgetOne sets this to true when the end
   * time is earlier than the start time.
   */
  highlightSelectedDate?: boolean;

  onClose: () => void;

  /*
   * Called after the user selects a date belonging to the
   * currently displayed month.
   */
  onSelectDate?: (
    date: Date
  ) => void;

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

const DateTimeWidgetModalEnd: React.FC<
  DateTimeWidgetModalEndProps
> = ({
  isOpen,
  position,
  modalRef,
  endDateTime,
  highlightSelectedDate = false,
  onClose,
  onSelectDate,
  children,
}) => {
  /*
   * Stores the currently selected calendar date.
   *
   * Month navigation does not change this value.
   */
  const [
    selectedDateTime,
    setSelectedDateTime,
  ] = useState<Date | null>(() => {
    return endDateTime
      ? new Date(
          endDateTime.getTime()
        )
      : null;
  });

  /*
   * Controls which month is currently displayed.
   */
  const [
    displayedMonth,
    setDisplayedMonth,
  ] = useState<Date>(() => {
    const initialDate =
      endDateTime ?? new Date();

    return getFirstDayOfMonth(
      initialDate
    );
  });

  /*
   * Synchronises the calendar with the active sidebar end
   * date whenever that value changes.
   */
  useEffect(() => {
    if (!endDateTime) {
      return;
    }

    const nextSelectedDateTime =
      new Date(
        endDateTime.getTime()
      );

    setSelectedDateTime(
      nextSelectedDateTime
    );

    setDisplayedMonth(
      getFirstDayOfMonth(
        nextSelectedDateTime
      )
    );
  }, [endDateTime]);

  /*
   * Produces a fixed six-row calendar grid.
   */
  const {
    calendarDays,
    today,
  } = useMemo(() => {
    const year =
      displayedMonth.getFullYear();

    const month =
      displayedMonth.getMonth();

    const monthStart = new Date(
      year,
      month,
      1
    );

    const firstDayIndex =
      monthStart.getDay();

    const gridStart = new Date(
      year,
      month,
      1 - firstDayIndex
    );

    const calendarDays =
      Array.from(
        {
          length: 42,
        },
        (
          _,
          dayIndex
        ) => {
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
    event: React.MouseEvent<HTMLButtonElement>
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
    event: React.MouseEvent<HTMLButtonElement>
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
      (
        date: Date
      ) => {
        const belongsToDisplayedMonth =
          isDateInMonth(
            date,
            displayedMonth
          );

        /*
         * Previous-month and next-month calendar cells
         * behave only as navigation controls.
         *
         * They do not update the sidebar and do not close
         * the modal.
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
         * Preserve the time belonging to the active sidebar
         * input while replacing its year, month and day.
         */
        const nextSelectedDate =
          selectedDateTime
            ? new Date(
                selectedDateTime.getTime()
              )
            : endDateTime
              ? new Date(
                  endDateTime.getTime()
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

        /*
         * Update RightSidebarWidgetOne before closing.
         */
        onSelectDate?.(
          new Date(
            nextSelectedDate.getTime()
          )
        );

        onClose();
      },
      [
        displayedMonth,
        endDateTime,
        onClose,
        onSelectDate,
        selectedDateTime,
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
      aria-modal="false"
      aria-label="Select end date"
      data-selected-date={
        selectedDateLabel
      }
      data-end-time-before-start={
        highlightSelectedDate
          ? "true"
          : "false"
      }
    >
      <div
        className={
          styles.dateTimeWidgetModalHeader
        }
      >
        <h5>
          Select End Date
        </h5>

        <button
          type="button"
          className={
            styles.closeRightSidebarButton
          }
          aria-label="Close date and time modal"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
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
              const isInDisplayedMonth =
                isDateInMonth(
                  date,
                  displayedMonth
                );

              const dateIsToday =
                isSameDay(
                  date,
                  today
                );

              const dateIsSelected =
                selectedDateTime !==
                  null &&
                isSameDay(
                  date,
                  selectedDateTime
                );

              const selectedDateNeedsHighlight =
                dateIsSelected &&
                highlightSelectedDate;

              const dayButtonClasses =
                [
                  styles.calendarDayButton,

                  !isInDisplayedMonth
                    ? styles.calendarDayOutsideMonth
                    : "",

                  dateIsSelected
                    ? styles.calendarDaySelected
                    : "",

                  selectedDateNeedsHighlight
                    ? styles.calendarDaySelectedBeforeStart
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
                      day: "numeric",
                      month: "long",
                      year: "numeric",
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

export default DateTimeWidgetModalEnd;