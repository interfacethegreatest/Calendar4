"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { createPortal } from "react-dom";
import styles from "./EndTimeWidgetModal.module.css";

type TimeModalPosition = {
  top: number;
  left: number;
};

type TimeOption = {
  value: string;
  label: string;
};

type EndTimeWidgetModalProps = {
  isOpen: boolean;
  position: TimeModalPosition;
  modalRef: React.Ref<HTMLDivElement>;
  startTime: string;
  selectedTime: string;
  onSelectTime: (time: string) => void;
  onClose: () => void;
};

const TIME_INTERVAL_MINUTES = 15;
const MINUTES_IN_DAY = 24 * 60;

const formatTimeValue = (
  totalMinutes: number
): string => {
  const hours24 = Math.floor(
    totalMinutes / 60
  );

  const minutes =
    totalMinutes % 60;

  const period =
    hours24 < 12 ? "AM" : "PM";

  const hours12 =
    hours24 % 12 || 12;

  return `${String(hours12).padStart(
    2,
    "0"
  )}:${String(minutes).padStart(
    2,
    "0"
  )} ${period}`;
};

const formatTimeLabel = (
  value: string
): string => {
  return value.replace(/^0/, "");
};

const getTimeMinutes = (
  value: string
): number | null => {
  const match =
    /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(
      value.trim()
    );

  if (!match) {
    return null;
  }

  const displayHours = Number(match[1]);
  const minutes = Number(match[2]);
  const period =
    match[3].toUpperCase();

  if (
    displayHours < 1 ||
    displayHours > 12
  ) {
    return null;
  }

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
    hours += 12;
  }

  return hours * 60 + minutes;
};

const timeOptions: TimeOption[] =
  Array.from(
    {
      length:
        MINUTES_IN_DAY /
        TIME_INTERVAL_MINUTES,
    },
    (_, index) => {
      const value = formatTimeValue(
        index * TIME_INTERVAL_MINUTES
      );

      return {
        value,
        label: formatTimeLabel(value),
      };
    }
  );

const assignRef = <T,>(
  ref: React.Ref<T>,
  value: T | null
) => {
  if (typeof ref === "function") {
    ref(value);
    return;
  }

  if (ref) {
    (
      ref as React.MutableRefObject<
        T | null
      >
    ).current = value;
  }
};

const EndTimeWidgetModal: React.FC<
  EndTimeWidgetModalProps
> = ({
  isOpen,
  position,
  modalRef,
  startTime,
  selectedTime,
  onSelectTime,
  onClose,
}) => {
  const internalModalRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const optionRefs = useRef<
    Array<HTMLButtonElement | null>
  >([]);

  const selectedIndex = useMemo(
    () =>
      timeOptions.findIndex(
        (option) =>
          option.value === selectedTime
      ),
    [selectedTime]
  );

  const selectedTimeIsBeforeStart =
    useMemo(() => {
      const startMinutes =
        getTimeMinutes(startTime);

      const selectedMinutes =
        getTimeMinutes(selectedTime);

      if (
        startMinutes === null ||
        selectedMinutes === null
      ) {
        return false;
      }

      return (
        selectedMinutes < startMinutes
      );
    }, [selectedTime, startTime]);

  const setModalRef = useCallback(
    (element: HTMLDivElement | null) => {
      internalModalRef.current = element;
      assignRef(modalRef, element);
    },
    [modalRef]
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const frameId =
      window.requestAnimationFrame(() => {
        internalModalRef.current?.focus({
          preventScroll: true,
        });

        if (selectedIndex >= 0) {
          optionRefs.current[
            selectedIndex
          ]?.scrollIntoView({
            block: "center",
          });
        }
      });

    return () => {
      window.cancelAnimationFrame(
        frameId
      );
    };
  }, [isOpen, selectedIndex]);

  const focusOption = useCallback(
    (index: number) => {
      const wrappedIndex =
        (index + timeOptions.length) %
        timeOptions.length;

      optionRefs.current[
        wrappedIndex
      ]?.focus();
    },
    []
  );

  const handleKeyDown = useCallback(
    (
      event: React.KeyboardEvent<HTMLDivElement>
    ) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (
        event.key !== "ArrowDown" &&
        event.key !== "ArrowUp"
      ) {
        return;
      }

      event.preventDefault();

      const focusedIndex =
        optionRefs.current.findIndex(
          (option) =>
            option ===
            document.activeElement
        );

      const fallbackIndex =
        selectedIndex >= 0
          ? selectedIndex
          : 0;

      const currentIndex =
        focusedIndex >= 0
          ? focusedIndex
          : fallbackIndex;

      focusOption(
        currentIndex +
          (event.key === "ArrowDown"
            ? 1
            : -1)
      );
    },
    [
      focusOption,
      onClose,
      selectedIndex,
    ]
  );

  if (
    !isOpen ||
    typeof document === "undefined"
  ) {
    return null;
  }

  return createPortal(
    <div
      ref={setModalRef}
      className={styles.timeModal}
      style={{
        top: position.top,
        left: position.left,
      }}
      role="listbox"
      aria-label="Select end time"
      aria-activedescendant={
        selectedIndex >= 0
          ? `end-time-option-${selectedIndex}`
          : undefined
      }
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.timeList}>
        {timeOptions.map(
          (option, index) => {
            const isSelected =
              option.value ===
              selectedTime;

            const selectedBeforeStart =
              isSelected &&
              selectedTimeIsBeforeStart;

            const optionClasses = [
              styles.timeOption,
              isSelected
                ? styles.selectedTimeOption
                : "",
              selectedBeforeStart
                ? styles.selectedBeforeStartTimeOption
                : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <button
                key={option.value}
                id={`end-time-option-${index}`}
                ref={(element) => {
                  optionRefs.current[
                    index
                  ] = element;
                }}
                type="button"
                role="option"
                aria-selected={
                  isSelected
                }
                className={
                  optionClasses
                }
                onPointerDown={(
                  event
                ) => {
                  event.preventDefault();
                }}
                onClick={() => {
                  onSelectTime(
                    option.value
                  );
                }}
              >
                {option.label}
              </button>
            );
          }
        )}
      </div>
    </div>,
    document.body
  );
};

export default EndTimeWidgetModal;