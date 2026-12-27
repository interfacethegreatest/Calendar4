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
import EndTimeWidgetModal from "@/components/modals/EndTimeWidgetModal/EndTimeWidgetModal";
import EventRepeatModal, {
  type CustomRepeatSettings,
  type EventRepeatOption,
  type Weekday,
} from "@/components/modals/EventRepeatModal/EventRepeatModal";
import AddBufferModal, {
  AdvancedBuffers,
  type BufferOption,
} from "@/components/modals/AddBufferModal/AddBufferModal";
import TimeZoneModal, { type TimeZoneSettings } from "@/components/modals/TimeZoneModal/TimeZoneModal";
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
  | "startTime"
  | "endTime";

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

const TIME_MODAL_WIDTH = 88;
const TIME_MODAL_HEIGHT = 211;
const TIME_MODAL_GAP = 4;
const TIME_MODAL_VIEWPORT_PADDING = 8;

const REPEAT_MODAL_WIDTH = 342;
const REPEAT_MODAL_HEIGHT = 300;
const REPEAT_MODAL_GAP = 4;
const REPEAT_MODAL_VIEWPORT_PADDING = 8;

const BUFFER_MODAL_WIDTH = 341;
const BUFFER_MODAL_HEIGHT = 379;
const BUFFER_MODAL_GAP = 4;
const BUFFER_MODAL_VIEWPORT_PADDING = 8;

/*
 * Position tuning for the buffer modal.
 *
 * Horizontal offset:
 *   negative = farther left
 *   positive = farther right
 *
 * Vertical offset:
 *   negative = higher
 *   positive = lower
 */
const BUFFER_MODAL_HORIZONTAL_OFFSET = -12;
const BUFFER_MODAL_VERTICAL_OFFSET = 185;

/*
 * Position tuning for the repeat modal.
 *
 * Horizontal offset:
 *   negative = farther left
 *   positive = farther right
 *
 * Vertical offset:
 *   negative = higher
 *   positive = lower
 */
const REPEAT_MODAL_HORIZONTAL_OFFSET = -12;
const REPEAT_MODAL_VERTICAL_OFFSET = 265;

const TIME_BUTTON_REVEAL_MS = 260;
const SUPPRESSED_CLICK_RESET_MS = 500;

const RESET_START_TIME = "09:00 AM";
const RESET_END_TIME = "10:00 AM";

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


const weekdayDisplayOrder: Weekday[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const formatCustomRepeatEndDate = (
  date: Date
): string => {
  return date.toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );
};

const formatCustomRepeatSummary = (
  settings: CustomRepeatSettings
): string => {
  const singularUnit: Record<
    CustomRepeatSettings["unit"],
    string
  > = {
    days: "day",
    weeks: "week",
    months: "month",
    years: "year",
  };


  const frequency =
    settings.interval === 1
      ? `Every ${singularUnit[settings.unit]}`
      : `Every ${settings.interval} ${settings.unit}`;

  const orderedWeekdays =
    weekdayDisplayOrder.filter(
      (weekday) =>
        settings.weekdays.includes(weekday)
    );

  const weekdayText =
    settings.unit === "weeks" &&
    orderedWeekdays.length > 0
      ? ` on ${orderedWeekdays.join(", ")}`
      : "";

  const endText =
    settings.endMode === "on"
      ? ` until ${formatCustomRepeatEndDate(
          settings.endDate
        )}`
      : "";

  return `${frequency}${weekdayText}${endText}`;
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

/*
 * Prevents the end date from being before the start date.
 *
 * The time values are deliberately not compared here.
 * An end time before the start time is preserved and shown
 * using the warning/highlight styling instead.
 */
const keepScheduleRangeValid = (
  values: ScheduleInputValues
): ScheduleInputValues => {
  const startDateMs =
    getScheduleDateTimeMs(
      values.startDate,
      "12:00 AM"
    );

  const endDateMs =
    getScheduleDateTimeMs(
      values.endDate,
      "12:00 AM"
    );

  if (
    startDateMs === null ||
    endDateMs === null ||
    endDateMs >= startDateMs
  ) {
    return values;
  }

  return {
    ...values,
    endDate: values.startDate,
  };
};

const getModalTargetForInput = (
  inputId: ScheduleInputId
): ScheduleModalTarget => {
  return inputId;
};

const RightSidebarWidgetOne: React.FC<
  RightSidebarWidgetOneProps
> = ({
  sidebarRef,
}) => {
  const [zoneOpen, setZoneOpen] = useState(false);
  const zoneButtonRef = useRef<HTMLButtonElement>(null);
  const [zones, setZones] = useState<TimeZoneSettings>({
    separate: false, start: "Europe/London", end: "Europe/London",
  });

  const [allDay, setAllDay] =
    useState(false);

  const [
    selectedRepeat,
    setSelectedRepeat,
  ] = useState<EventRepeatOption>(
    "Does not repeat"
  );

  /*
   * Presentation-only Custom repeat text.
   *
   * We intentionally do NOT retain the structured Custom repeat
   * settings in this widget. The string exists only so the current
   * sidebar can visually reflect what the user just chose.
   *
   * It is never sent to a parent, localStorage, sessionStorage,
   * a network request, or any persistence layer.
   */
  const [
    customRepeatDisplayText,
    setCustomRepeatDisplayText,
  ] = useState("");

  const [
    repeatModalOpen,
    setRepeatModalOpen,
  ] = useState(false);

  const [
    bufferModalOpen,
    setBufferModalOpen,
  ] = useState(false);

  const [
    selectedBuffer,
    setSelectedBuffer,
  ] = useState<BufferOption | null>(null);

  // Advanced buffers belong to the sidebar component, not a formatter.
  const [advancedBuffers, setAdvancedBuffers] =
    useState<AdvancedBuffers>({
      before: null,
      after: null,
    });

  /*
   * Mirrors the All day state synchronously so a blur event
   * cannot restore a time value after the toggle clears it.
   */
  const allDayRef = useRef(false);

  const [
    timeButtonsReveal,
    setTimeButtonsReveal,
  ] = useState(false);

  /*
   * Keeps the warning colour active while the user is
   * editing an end-time value that is temporarily incomplete,
   * such as "05:".
   */
  const [
    endTimeIsBeingEdited,
    setEndTimeIsBeingEdited,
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
    timeModalPosition,
    setTimeModalPosition,
  ] = useState<ModalPosition>({
    top: 0,
    left: 0,
  });

  const [
    repeatModalPosition,
    setRepeatModalPosition,
  ] = useState<ModalPosition>({
    top: 0,
    left: 0,
  });

  const [
    bufferModalPosition,
    setBufferModalPosition,
  ] = useState<ModalPosition>({
    top: 0,
    left: 0,
  });

  const scheduleModalOpen =
    activeScheduleModal !== null;

  /*
   * Repeating schedules use the four-row presentation while
   * All day is off. Custom gets a slightly taller variant so
   * long weekday/end-date summaries can wrap like the reference.
   */
  const zoneLayoutExpanded = !allDay && (zones.separate || zones.start !== "Europe/London");

  const repeatLayoutExpanded =
    !allDay &&
    selectedRepeat !== "Does not repeat";

  const customRepeatLayoutExpanded =
    repeatLayoutExpanded &&
    selectedRepeat === "Custom";

  const repeatDisplayText = useMemo(
    () => {
      if (selectedRepeat !== "Custom") {
        return selectedRepeat;
      }

      /*
       * If Custom has been opened but not submitted yet, keep the
       * row descriptive without implying any settings were saved.
       */
      return (
        customRepeatDisplayText ||
        "Custom"
      );
    },
    [
      customRepeatDisplayText,
      selectedRepeat,
    ]
  );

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

  const repeatButtonRef =
    useRef<HTMLButtonElement | null>(
      null
    );

  const bufferButtonRef =
    useRef<HTMLButtonElement | null>(
      null
    );

  const bufferModalRef =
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

  const endTimeModalRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const timeButtonsRevealTimeoutRef =
    useRef<ReturnType<
      typeof window.setTimeout
    > | null>(null);

  const suppressNextWidgetClickRef =
    useRef(false);

  /*
   * When the active time modal is closed by clicking its
   * input again, the following focus event must not reopen
   * the modal. This allows the caret to enter the text input.
   */
  const skipNextScheduleInputFocusRef =
    useRef<ScheduleInputId | null>(
      null
    );

  /*
   * Stores the last comparison result so the AliceBlue
   * warning remains visible while the user types a partial
   * end-time value.
   */
  const lastResolvedEndTimeBeforeStartRef =
    useRef(false);

  const suppressNextWidgetClickResetTimeoutRef =
    useRef<ReturnType<
      typeof window.setTimeout
    > | null>(null);

  /*
   * All-day date modals use midnight only as an internal
   * Date value. The time inputs themselves remain empty.
   */
  const startModalDateTime = useMemo(
    () =>
      getScheduleDateTime(
        scheduleInputValues.startDate,
        allDay
          ? "12:00 AM"
          : scheduleInputValues.startTime
      ),
    [
      allDay,
      scheduleInputValues.startDate,
      scheduleInputValues.startTime,
    ]
  );

  const endModalDateTime = useMemo(
    () =>
      getScheduleDateTime(
        scheduleInputValues.endDate,
        allDay
          ? "12:00 AM"
          : scheduleInputValues.endTime
      ),
    [
      allDay,
      scheduleInputValues.endDate,
      scheduleInputValues.endTime,
    ]
  );

  /*
   * Compares only the clock values.
   *
   * A null result means that one of the fields currently
   * contains an incomplete or invalid value while being
   * edited.
   */
  const resolvedEndTimeIsBeforeStartTime =
    useMemo<boolean | null>(() => {
      const startTimeParts =
        getTimeParts(
          scheduleInputValues.startTime
        );

      const endTimeParts =
        getTimeParts(
          scheduleInputValues.endTime
        );

      if (
        !startTimeParts ||
        !endTimeParts
      ) {
        return null;
      }

      const startMinutes =
        startTimeParts.hours * 60 +
        startTimeParts.minutes;

      const endMinutes =
        endTimeParts.hours * 60 +
        endTimeParts.minutes;

      return (
        endMinutes < startMinutes
      );
    }, [
      scheduleInputValues.startTime,
      scheduleInputValues.endTime,
    ]);

  useEffect(() => {
    if (
      resolvedEndTimeIsBeforeStartTime ===
      null
    ) {
      return;
    }

    lastResolvedEndTimeBeforeStartRef.current =
      resolvedEndTimeIsBeforeStartTime;
  }, [
    resolvedEndTimeIsBeforeStartTime,
  ]);

  /*
   * While the user is typing a partial value, retain the
   * most recent warning state instead of removing the colour
   * as soon as the value temporarily stops matching the
   * complete time format.
   */
  const endTimeIsBeforeStartTime =
    resolvedEndTimeIsBeforeStartTime ??
    (
      endTimeIsBeingEdited
        ? lastResolvedEndTimeBeforeStartRef.current
        : false
    );

  /*
   * Time values must never affect date styling while All day
   * is active, even if a previous comparison was true.
   */
  const showEndBeforeStartHighlight =
    !allDay &&
    endTimeIsBeforeStartTime;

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

  const updateTimeModalPosition =
    useCallback(
      (
        inputId: TimeInputId
      ) => {
        const inputRect =
          scheduleInputRefs.current[
            inputId
          ]?.getBoundingClientRect();

        if (!inputRect) {
          return;
        }

        const centredLeft =
          inputRect.left +
          (inputRect.width -
            TIME_MODAL_WIDTH) /
            2;

        const maximumLeft = Math.max(
          TIME_MODAL_VIEWPORT_PADDING,
          window.innerWidth -
            TIME_MODAL_WIDTH -
            TIME_MODAL_VIEWPORT_PADDING
        );

        const left = Math.min(
          Math.max(
            centredLeft,
            TIME_MODAL_VIEWPORT_PADDING
          ),
          maximumLeft
        );

        const topBelow =
          inputRect.bottom +
          TIME_MODAL_GAP;

        const fitsBelow =
          topBelow +
            TIME_MODAL_HEIGHT <=
          window.innerHeight -
            TIME_MODAL_VIEWPORT_PADDING;

        const top = fitsBelow
          ? topBelow
          : Math.max(
              TIME_MODAL_VIEWPORT_PADDING,
              inputRect.top -
                TIME_MODAL_GAP -
                TIME_MODAL_HEIGHT
            );

        setTimeModalPosition({
          top,
          left,
        });
      },
      []
    );

  /*
   * The repeat modal uses viewport coordinates because the
   * modal itself is portalled to document.body.
   *
   * Preferred position:
   * - immediately to the left of this sidebar widget;
   * - bottom edge aligned with the "Does not repeat" button.
   *
   * If that position would leave the viewport, the modal is
   * clamped into view. On very narrow layouts it can fall back
   * to the right side of the widget when there is more room.
   */
  const updateRepeatModalPosition =
    useCallback(() => {
      const buttonRect =
        repeatButtonRef.current?.getBoundingClientRect();

      const widgetRect =
        widgetRef.current?.getBoundingClientRect();

      if (!buttonRect || !widgetRect) {
        return;
      }

      const viewportWidth =
        window.innerWidth;

      const viewportHeight =
        window.innerHeight;

      const availableModalWidth = Math.max(
        0,
        viewportWidth -
          REPEAT_MODAL_VIEWPORT_PADDING * 2
      );

      const availableModalHeight = Math.max(
        0,
        viewportHeight -
          REPEAT_MODAL_VIEWPORT_PADDING * 2
      );

      const modalWidth = Math.min(
        REPEAT_MODAL_WIDTH,
        availableModalWidth
      );

      const modalHeight = Math.min(
        REPEAT_MODAL_HEIGHT,
        availableModalHeight
      );

      const preferredLeft =
        widgetRect.left -
        modalWidth -
        REPEAT_MODAL_GAP +
        REPEAT_MODAL_HORIZONTAL_OFFSET;

      const rightSideLeft =
        widgetRect.right +
        REPEAT_MODAL_GAP +
        REPEAT_MODAL_HORIZONTAL_OFFSET;

      const canFitOnLeft =
        preferredLeft >=
        REPEAT_MODAL_VIEWPORT_PADDING;

      const canFitOnRight =
        rightSideLeft + modalWidth <=
        viewportWidth -
          REPEAT_MODAL_VIEWPORT_PADDING;

      let nextLeft = preferredLeft;

      if (!canFitOnLeft && canFitOnRight) {
        nextLeft = rightSideLeft;
      }

      const maximumLeft = Math.max(
        REPEAT_MODAL_VIEWPORT_PADDING,
        viewportWidth -
          modalWidth -
          REPEAT_MODAL_VIEWPORT_PADDING
      );

      const left = Math.min(
        Math.max(
          nextLeft,
          REPEAT_MODAL_VIEWPORT_PADDING
        ),
        maximumLeft
      );

      const preferredTop =
        buttonRect.bottom -
        modalHeight +
        REPEAT_MODAL_VERTICAL_OFFSET;

      const maximumTop = Math.max(
        REPEAT_MODAL_VIEWPORT_PADDING,
        viewportHeight -
          modalHeight -
          REPEAT_MODAL_VIEWPORT_PADDING
      );

      const top = Math.min(
        Math.max(
          preferredTop,
          REPEAT_MODAL_VIEWPORT_PADDING
        ),
        maximumTop
      );

      setRepeatModalPosition({
        top,
        left,
      });
    }, []);

const updateBufferModalPosition =
  useCallback(() => {
    const buttonRect =
      bufferButtonRef.current?.getBoundingClientRect();

    const widgetRect =
      widgetRef.current?.getBoundingClientRect();

    if (!buttonRect || !widgetRect) {
      return;
    }

    const viewportWidth =
      window.innerWidth;

    const viewportHeight =
      window.innerHeight;

    const modalWidth = Math.min(
      BUFFER_MODAL_WIDTH,
      Math.max(
        0,
        viewportWidth -
          BUFFER_MODAL_VIEWPORT_PADDING * 2
      )
    );

    const modalHeight = Math.min(
      BUFFER_MODAL_HEIGHT,
      Math.max(
        0,
        viewportHeight -
          BUFFER_MODAL_VIEWPORT_PADDING * 2
      )
    );

    /*
     * ------------------------------------------------
     * 1. Calculate the NORMAL horizontal position.
     * ------------------------------------------------
     *
     * Do NOT apply the manual offset yet.
     */
    const preferredLeft =
      widgetRect.left -
      modalWidth -
      BUFFER_MODAL_GAP;

    const rightSideLeft =
      widgetRect.right +
      BUFFER_MODAL_GAP;

    const canFitOnLeft =
      preferredLeft >=
      BUFFER_MODAL_VIEWPORT_PADDING;

    const canFitOnRight =
      rightSideLeft +
        modalWidth <=
      viewportWidth -
        BUFFER_MODAL_VIEWPORT_PADDING;

    let baseLeft =
      preferredLeft;

    if (
      !canFitOnLeft &&
      canFitOnRight
    ) {
      baseLeft =
        rightSideLeft;
    }

    const maximumLeft =
      Math.max(
        BUFFER_MODAL_VIEWPORT_PADDING,
        viewportWidth -
          modalWidth -
          BUFFER_MODAL_VIEWPORT_PADDING
      );

    /*
     * Clamp only the BASE position.
     */
    const clampedBaseLeft =
      Math.min(
        Math.max(
          baseLeft,
          BUFFER_MODAL_VIEWPORT_PADDING
        ),
        maximumLeft
      );

    /*
     * ------------------------------------------------
     * 2. Calculate the NORMAL vertical position.
     * ------------------------------------------------
     *
     * Bottom of modal aligns to the buffer button.
     * Again, no manual offset yet.
     */
    const baseTop =
      buttonRect.bottom -
      modalHeight;

    const maximumTop =
      Math.max(
        BUFFER_MODAL_VIEWPORT_PADDING,
        viewportHeight -
          modalHeight -
          BUFFER_MODAL_VIEWPORT_PADDING
      );

    /*
     * Clamp only the BASE position.
     */
    const clampedBaseTop =
      Math.min(
        Math.max(
          baseTop,
          BUFFER_MODAL_VIEWPORT_PADDING
        ),
        maximumTop
      );

    /*
     * ------------------------------------------------
     * 3. Apply MANUAL positioning LAST.
     * ------------------------------------------------
     *
     * Keep user-supplied offsets, but clamp the final result
     * so the entire modal stays visible in the viewport.
     */
    const left = Math.min(
      Math.max(
        clampedBaseLeft + BUFFER_MODAL_HORIZONTAL_OFFSET,
        BUFFER_MODAL_VIEWPORT_PADDING
      ),
      maximumLeft
    );

    const top = Math.min(
      Math.max(
        clampedBaseTop + BUFFER_MODAL_VERTICAL_OFFSET,
        BUFFER_MODAL_VIEWPORT_PADDING
      ),
      maximumTop
    );

    setBufferModalPosition({
      top,
      left,
    });
  }, []);

  const closeScheduleModal =
    useCallback(() => {
      setActiveScheduleModal(null);
    }, []);

  const closeRepeatModal =
    useCallback(() => {
      setRepeatModalOpen(false);
    }, []);

  const closeBufferModal =
    useCallback(() => {
      setBufferModalOpen(false);
    }, []);

  const openRepeatModal =
    useCallback(() => {
      closeScheduleModal();
      setZoneOpen(false);
      closeBufferModal();
      updateRepeatModalPosition();
      setRepeatModalOpen(true);
    }, [
      closeBufferModal,
      closeScheduleModal,
      updateRepeatModalPosition,
    ]);

  const handleRepeatSelect =
    useCallback(
      (repeatValue: EventRepeatOption) => {
        setSelectedRepeat(repeatValue);
        setRepeatModalOpen(false);
      },
      []
    );

  const handleCustomRepeatSave =
    useCallback(
      (settings: CustomRepeatSettings) => {
        /*
         * Front-end presentation only.
         *
         * Convert the current modal choices directly into the text
         * shown in row 3, then discard the structured settings.
         * Reopening Custom therefore starts from the modal's normal
         * defaults instead of loading the previous choices.
         */
        setCustomRepeatDisplayText(
          formatCustomRepeatSummary(settings)
        );

        setSelectedRepeat("Custom");
        setRepeatModalOpen(false);
      },
      []
    );

  const openBufferModal =
    useCallback(() => {
      closeScheduleModal();
      setZoneOpen(false);
      closeRepeatModal();
      updateBufferModalPosition();
      setBufferModalOpen(true);
    }, [
      closeRepeatModal,
      closeScheduleModal,
      updateBufferModalPosition,
    ]);

  const handleBufferButtonClick =
    useCallback(() => {
      if (bufferModalOpen) {
        closeBufferModal();
        return;
      }

      openBufferModal();
    }, [
      bufferModalOpen,
      closeBufferModal,
      openBufferModal,
    ]);

  const handleBufferSelect =
    useCallback(
      (bufferValue: BufferOption) => {
        setSelectedBuffer(bufferValue);
        setBufferModalOpen(false);
      },
      []
    );

  const openScheduleModal =
    useCallback(
      (
        target: ScheduleModalTarget
      ) => {
        setZoneOpen(false);
      closeBufferModal();

        if (
          target === "startTime" ||
          target === "endTime"
        ) {
          updateTimeModalPosition(
            target
          );
        } else {
          updateDateTimeModalPosition();
        }

        setActiveScheduleModal(target);
      },
      [
        closeBufferModal,
        updateDateTimeModalPosition,
        updateTimeModalPosition,
      ]
    );

  const handleScheduleInputFocus =
    useCallback(
      (
        inputId: ScheduleInputId
      ) => {
        if (
          skipNextScheduleInputFocusRef.current ===
          inputId
        ) {
          skipNextScheduleInputFocusRef.current =
            null;

          return;
        }

        const target =
          getModalTargetForInput(
            inputId
          );

        openScheduleModal(target);
      },
      [openScheduleModal]
    );

  /*
   * When a modal is already open, clicking another schedule
   * input closes the current modal first.
   *
   * A second click opens the newly requested modal. This
   * preserves the existing close-first interaction.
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
          /*
           * Clicking the same active time input again closes
           * its listbox without cancelling the pointer event.
           *
           * The browser can therefore focus the input and
           * place the caret, allowing normal text editing.
           */
          if (
            activeScheduleModal ===
              target &&
            (
              inputId ===
                "startTime" ||
              inputId ===
                "endTime"
            )
          ) {
            skipNextScheduleInputFocusRef.current =
              inputId;

            closeScheduleModal();

            return;
          }

          closeScheduleModal();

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

        openScheduleModal(target);
      },
      [
        activeScheduleModal,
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
                [inputId]:
                  formattedDate,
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
      (
        selectedDate: Date
      ) => {
        applyModalDateSelection(
          "startDate",
          selectedDate
        );
      },
      [applyModalDateSelection]
    );

  const handleEndModalDateSelect =
    useCallback(
      (
        selectedDate: Date
      ) => {
        applyModalDateSelection(
          "endDate",
          selectedDate
        );
      },
      [applyModalDateSelection]
    );

  const handleStartTimeSelect =
    useCallback(
      (
        selectedTime: string
      ) => {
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

  const handleEndTimeSelect =
    useCallback(
      (
        selectedTime: string
      ) => {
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
                endTime:
                  normalisedTime,
              });

            lastValidScheduleInputValuesRef.current =
              rangeCheckedValues;

            return rangeCheckedValues;
          }
        );

        setEndTimeIsBeingEdited(false);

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
            (
              nextInputId ===
                "startTime" ||
              nextInputId ===
                "endTime"
            )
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
            window.setTimeout(
              () => {
                setTimeButtonsReveal(
                  false
                );
              },
              TIME_BUTTON_REVEAL_MS
            );
        }
      );
    }, []);

  const handleAllDayToggle =
    useCallback(
      (
        event: React.MouseEvent<HTMLButtonElement>
      ) => {
        event.stopPropagation();

        const nextAllDay =
          !allDay;

        /*
         * Set the ref before any state updates so a delayed
         * blur cannot write the previous time back into state.
         */
        allDayRef.current =
          nextAllDay;

        setAllDay(nextAllDay);
        setEndTimeIsBeingEdited(false);
        skipNextScheduleInputFocusRef.current =
          null;
        lastResolvedEndTimeBeforeStartRef.current =
          false;

        closeScheduleModal();
        closeRepeatModal();
        setZoneOpen(false);
      closeBufferModal();

        if (
          timeButtonsRevealTimeoutRef.current
        ) {
          window.clearTimeout(
            timeButtonsRevealTimeoutRef.current
          );

          timeButtonsRevealTimeoutRef.current =
            null;
        }

        if (nextAllDay) {
          setTimeButtonsReveal(false);

          setScheduleInputValues(
            (currentValues) => {
              const allDayValues: ScheduleInputValues = {
                ...currentValues,
                startTime: "",
                endTime: "",
              };

              lastValidScheduleInputValuesRef.current =
                allDayValues;

              return allDayValues;
            }
          );

          return;
        }

        setScheduleInputValues(
          (currentValues) => {
            const resetTimedValues: ScheduleInputValues = {
              ...currentValues,
              startTime:
                RESET_START_TIME,
              endTime:
                RESET_END_TIME,
            };

            lastValidScheduleInputValuesRef.current =
              resetTimedValues;

            return resetTimedValues;
          }
        );

        triggerTimeButtonsReveal();
      },
      [
        allDay,
        closeBufferModal,
        closeRepeatModal,
        closeScheduleModal,
        triggerTimeButtonsReveal,
      ]
    );

  const updateScheduleInputValue =
    useCallback(
      (
        inputId: ScheduleInputId,
        value: string
      ) => {
        setScheduleInputValues(
          (currentValues) => ({
            ...currentValues,
            [inputId]: value,
          })
        );
      },
      []
    );

  const commitScheduleInputValue =
    useCallback(
      (
        inputId: ScheduleInputId,
        value: string
      ) => {
        if (
          allDayRef.current &&
          (
            inputId === "startTime" ||
            inputId === "endTime"
          )
        ) {
          return;
        }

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
                        .current[
                          inputId
                        ],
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

  const handleScheduleInputKeyDown =
    useCallback(
      (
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
      },
      [
        closeScheduleModal,
        commitScheduleInputValue,
        focusScheduleInput,
        getNextScheduleInputId,
      ]
    );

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
          window.setTimeout(
            () => {
              suppressNextWidgetClickRef.current =
                false;

              suppressNextWidgetClickResetTimeoutRef.current =
                null;
            },
            SUPPRESSED_CLICK_RESET_MS
          );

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
        (
          startDateTimeModalRef.current?.contains(
            target
          ) ?? false
        ) ||
        (
          endDateTimeModalRef.current?.contains(
            target
          ) ?? false
        ) ||
        (
          startTimeModalRef.current?.contains(
            target
          ) ?? false
        ) ||
        (
          endTimeModalRef.current?.contains(
            target
          ) ?? false
        );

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
    if (!repeatModalOpen) {
      return;
    }

    const handleRepeatWindowChange =
      () => {
        updateRepeatModalPosition();
      };

    window.addEventListener(
      "resize",
      handleRepeatWindowChange
    );

    window.addEventListener(
      "scroll",
      handleRepeatWindowChange,
      true
    );

    return () => {
      window.removeEventListener(
        "resize",
        handleRepeatWindowChange
      );

      window.removeEventListener(
        "scroll",
        handleRepeatWindowChange,
        true
      );
    };
  }, [
    repeatModalOpen,
    updateRepeatModalPosition,
  ]);

  useEffect(() => {
    if (!bufferModalOpen) {
      return;
    }

    const handleBufferDocumentPointerDown = (
      event: PointerEvent
    ) => {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      const clickedButton =
        bufferButtonRef.current?.contains(
          target
        ) ?? false;

      const clickedModal =
        bufferModalRef.current?.contains(
          target
        ) ?? false;

      if (clickedButton || clickedModal) {
        return;
      }

      closeBufferModal();
    };

    document.addEventListener(
      "pointerdown",
      handleBufferDocumentPointerDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleBufferDocumentPointerDown
      );
    };
  }, [
    bufferModalOpen,
    closeBufferModal,
  ]);

  useEffect(() => {
    if (!bufferModalOpen) {
      return;
    }

    const handleBufferWindowChange = () => {
      updateBufferModalPosition();
    };

    window.addEventListener(
      "resize",
      handleBufferWindowChange
    );

    window.addEventListener(
      "scroll",
      handleBufferWindowChange,
      true
    );

    return () => {
      window.removeEventListener(
        "resize",
        handleBufferWindowChange
      );

      window.removeEventListener(
        "scroll",
        handleBufferWindowChange,
        true
      );
    };
  }, [
    bufferModalOpen,
    updateBufferModalPosition,
  ]);

  useEffect(() => {
    if (!scheduleModalOpen) {
      return;
    }

    const handleWindowChange =
      () => {
        if (
          activeScheduleModal ===
            "startTime" ||
          activeScheduleModal ===
            "endTime"
        ) {
          updateTimeModalPosition(
            activeScheduleModal
          );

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
    updateTimeModalPosition,
  ]);

  const formatZoneLabel = (zone: string, date: Date | null) => {
    const abbreviation = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      timeZoneName: "short",
    }).formatToParts(date ?? new Date()).find(
      (part) => part.type === "timeZoneName"
    )?.value ?? "GMT";
    return `(${abbreviation}) ${zone}`;
  };

  const zoneDisplayText = zoneLayoutExpanded
    ? zones.separate
      ? `${formatZoneLabel(zones.start, startModalDateTime)} → ${formatZoneLabel(zones.end, endModalDateTime)}`
      : formatZoneLabel(zones.start, startModalDateTime)
    : "Time zone";

  return (
    <>
      <div
        ref={widgetRef}
        className={`${
          styles.rightSidebarWidgetOne
        } ${
          repeatLayoutExpanded
            ? styles.rightSidebarWidgetRepeatExpanded
            : ""
        } ${
          customRepeatLayoutExpanded
            ? styles.rightSidebarWidgetCustomRepeatExpanded
            : ""
        } ${
          zoneLayoutExpanded
            ? styles.rightSidebarWidgetZoneExpanded
            : ""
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
          className={`${
            styles.widgetScheduleGrid
          } ${
            repeatLayoutExpanded
              ? styles.widgetScheduleGridRepeatExpanded
              : ""
          } ${
            customRepeatLayoutExpanded
              ? styles.widgetScheduleGridCustomRepeatExpanded
              : ""
          } ${
            zoneLayoutExpanded ? styles.widgetScheduleGridZoneExpanded : ""
          }`}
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
            className={`${
              styles.widgetAllDayText
            } ${
              styles.widgetScheduleMetadataText
            }`}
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
            } ${
              showEndBeforeStartHighlight
                ? styles.widgetEndBeforeStart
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
            aria-haspopup="listbox"
            aria-expanded={
              activeScheduleModal ===
              "endTime"
            }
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
            } ${
              activeScheduleModal ===
              "endTime"
                ? styles.widgetActiveTimeInput
                : ""
            } ${
              showEndBeforeStartHighlight
                ? styles.widgetEndBeforeStart
                : ""
            }`}
            onPointerDown={(event) => {
              handleScheduleInputPointerDown(
                event,
                "endTime"
              );
            }}
            onFocus={() => {
              setEndTimeIsBeingEdited(
                true
              );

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

              setEndTimeIsBeingEdited(
                false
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
            ref={repeatButtonRef}
            type="button"
            className={`${
              styles.widgetFooterButton
            } ${
              styles.widgetScheduleMetadataText
            } ${
              styles.widgetFooterRepeat
            }`}
            aria-haspopup="dialog"
            aria-expanded={repeatModalOpen}
            onClick={openRepeatModal}
          >
            {repeatDisplayText}
          </button>

          <button
            type="button"
            disabled={allDay}
            aria-hidden={allDay}
            tabIndex={allDay ? -1 : 0}
            className={`${
              styles.widgetFooterButton
            } ${
              styles.widgetScheduleMetadataText
            } ${
              styles.widgetFooterZone
            } ${
              allDay
                ? styles.widgetHiddenWhenAllDay
                : ""
            }`}
            ref={zoneButtonRef}
            aria-haspopup="dialog"
            aria-expanded={zoneOpen}
            onClick={() => {
              closeScheduleModal();
              closeRepeatModal();
              closeBufferModal();
              setZoneOpen((open) => !open);
            }}
          >
            {zoneDisplayText}
          </button>

          {(!repeatLayoutExpanded || zoneLayoutExpanded) && (
            <button
              ref={bufferButtonRef}
              type="button"
              disabled={allDay}
              aria-hidden={allDay}
              tabIndex={allDay ? -1 : 0}
              aria-haspopup="dialog"
              aria-expanded={bufferModalOpen}
              className={`${
                styles.widgetFooterButton
              } ${
                styles.widgetFooterBuffer
              } ${
                allDay
                  ? styles.widgetHiddenWhenAllDay
                  : ""
              }`}
              onClick={handleBufferButtonClick}
            >
              {zoneLayoutExpanded && selectedBuffer
                ? `${selectedBuffer.replace(" minutes", " min").replace(" hours", " hr").replace(" hour", " hr")} buffer`
                : selectedBuffer ?? "Add a buffer"}
            </button>
          )}
        </div>
      </div>

      <DateTimeWidgetModal
        isOpen={
          activeScheduleModal ===
          "startDate"
        }
        position={
          dateTimeModalPosition
        }
        modalRef={
          startDateTimeModalRef
        }
        startDateTime={
          startModalDateTime
        }
        onSelectDate={
          handleStartModalDateSelect
        }
        onClose={
          closeScheduleModal
        }
      />

      <DateTimeWidgetModalEnd
        isOpen={
          activeScheduleModal ===
          "endDate"
        }
        position={
          dateTimeModalPosition
        }
        modalRef={
          endDateTimeModalRef
        }
        endDateTime={
          endModalDateTime
        }
        highlightSelectedDate={
          showEndBeforeStartHighlight
        }
        onSelectDate={
          handleEndModalDateSelect
        }
        onClose={
          closeScheduleModal
        }
      />

      <StartTimeWidgetModal
        isOpen={
          activeScheduleModal ===
          "startTime"
        }
        position={
          timeModalPosition
        }
        modalRef={
          startTimeModalRef
        }
        selectedTime={
          scheduleInputValues.startTime
        }
        onSelectTime={
          handleStartTimeSelect
        }
        onClose={
          closeScheduleModal
        }
      />

      <EndTimeWidgetModal
        isOpen={
          activeScheduleModal ===
          "endTime"
        }
        position={
          timeModalPosition
        }
        modalRef={
          endTimeModalRef
        }
        startTime={
          scheduleInputValues.startTime
        }
        selectedTime={
          scheduleInputValues.endTime
        }
        onSelectTime={
          handleEndTimeSelect
        }
        onClose={
          closeScheduleModal
        }
      />

      <EventRepeatModal
        isOpen={repeatModalOpen}
        position={repeatModalPosition}
        value={selectedRepeat}
        onClose={closeRepeatModal}
        onSelect={handleRepeatSelect}
        onCustomSave={handleCustomRepeatSave}
      />

      <TimeZoneModal
        isOpen={zoneOpen && !allDay}
        anchorRef={zoneButtonRef}
        sidebarRef={sidebarRef}
        value={zones}
        startDate={startModalDateTime}
        endDate={endModalDateTime}
        onClose={() => setZoneOpen(false)}
        onSave={(next) => { setZones(next); setZoneOpen(false); }}
      />

      <AddBufferModal
        isOpen={bufferModalOpen}
        position={bufferModalPosition}
        modalRef={bufferModalRef}
        value={selectedBuffer}
        onSelect={handleBufferSelect}
        onClose={closeBufferModal}
        initialAdvancedBuffers={advancedBuffers}
        onSaveAdvanced={setAdvancedBuffers}
      />
    </>
  );
};

export default RightSidebarWidgetOne;