import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./style.module.css";
import { VscSmiley } from "react-icons/vsc";

type RightSidebarProps = {
  onClose: () => void;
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

const RightSidebar: React.FC<RightSidebarProps> = ({ onClose }) => {
  const [textBoxClicked, setTextBoxClicked] = useState(true);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");

  const [addTextValue, setAddTextValue] = useState("");
  const [addTextFocused, setAddTextFocused] = useState(false);
  const [addTextFlash, setAddTextFlash] = useState(false);

  const [allDay, setAllDay] = useState(false);

  const [dateTimeModalOpen, setDateTimeModalOpen] = useState(false);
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

  const currentPlaceholder = rotatingPlaceholders[placeholderIndex];

  const updateDateTimeModalPosition = useCallback(() => {
    const sidebarRect = rightSidebarRef.current?.getBoundingClientRect();

    if (!sidebarRect) return;

    setDateTimeModalPosition({
      top: sidebarRect.top + DATE_TIME_MODAL_TOP_OFFSET,
      left: sidebarRect.left - DATE_TIME_MODAL_WIDTH,
    });
  }, []);

  const openDateTimeModal = () => {
    updateDateTimeModalPosition();
    setDateTimeModalOpen(true);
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

      setDateTimeModalOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [dateTimeModalOpen]);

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

      <div
        ref={dateTimeWidgetRef}
        className={styles.rightSidebarWidgetOne}
        onClick={openDateTimeModal}
      >
        <div className={styles.widgetScheduleGrid}>
          <button type="button" className={styles.widgetDateButton}>
            05-23-2026
          </button>

          <button type="button" className={styles.widgetTimeButton}>
            6:30 AM
          </button>

          <button
            type="button"
            className={`${styles.widgetAllDayToggle} ${
              allDay ? styles.widgetAllDayToggleActive : ""
            }`}
            aria-label="All day toggle"
            aria-pressed={allDay}
            onClick={(event) => {
              event.stopPropagation();
              setAllDay((currentValue) => !currentValue);
            }}
          >
            <span />
          </button>

          <div className={styles.widgetAllDayText}>All day?</div>

          <button type="button" className={styles.widgetDateButton}>
            05-23-2026
          </button>

          <button type="button" className={styles.widgetTimeButton}>
            12:00 PM
          </button>

          <button
            type="button"
            className={`${styles.widgetFooterButton} ${styles.widgetFooterRepeat}`}
          >
            Does not repeat
          </button>

          <button
            type="button"
            className={`${styles.widgetFooterButton} ${styles.widgetFooterZone}`}
          >
            Time zone
          </button>

          <button
            type="button"
            className={`${styles.widgetFooterButton} ${styles.widgetFooterBuffer}`}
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