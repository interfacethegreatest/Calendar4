import React, { useEffect, useRef, useState } from "react";
import styles from "./style.module.css";
import { VscSmiley } from "react-icons/vsc";
import RightSidebarWidgetOne from "../../sections/RightSidebarWigetOne/RightSideBarWidgetOne";

type RightSidebarProps = {
  onClose: () => void;
  onTitleChange: (title: string) => void;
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

const RightSidebar: React.FC<RightSidebarProps> = ({
  onClose,
  onTitleChange,
}) => {
  const [textBoxClicked, setTextBoxClicked] = useState(true);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");

  const [addTextValue, setAddTextValue] = useState("");
  const [addTextFocused, setAddTextFocused] = useState(false);
  const [addTextFlash, setAddTextFlash] = useState(false);

  const rightSidebarRef = useRef<HTMLElement | null>(null);

  const addTextFlashTimeoutRef = useRef<number | undefined>(undefined);
  const titleUpdateTimerRef = useRef<number | undefined>(undefined);
  const flashFrameRef = useRef<number | null>(null);

  const currentPlaceholder = rotatingPlaceholders[placeholderIndex];

  useEffect(() => {
    const interval = window.setInterval(() => {
      setPlaceholderIndex((currentIndex) => {
        return (currentIndex + 1) % rotatingPlaceholders.length;
      });
    }, PLACEHOLDER_DURATION_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(addTextFlashTimeoutRef.current);
      window.clearTimeout(titleUpdateTimerRef.current);
      if (flashFrameRef.current !== null) {
        window.cancelAnimationFrame(flashFrameRef.current);
      }
    };
  }, []);

  const flashAddTextBox = () => {
    setAddTextFlash(false);
    window.clearTimeout(addTextFlashTimeoutRef.current);

    flashFrameRef.current = window.requestAnimationFrame(() => {
      flashFrameRef.current = null;
      setAddTextFlash(true);

      addTextFlashTimeoutRef.current = window.setTimeout(() => {
        setAddTextFlash(false);
      }, ADD_TEXT_FLASH_MS);
    });
  };

  const handleTitleInput = (value: string, source: "prompt" | "title") => {
    if (source === "prompt") {
      setInputValue(value);
    } else {
      setAddTextValue(value);
    }

    // Both inputs share one timer so a manual edit supersedes a pending prompt.
    window.clearTimeout(titleUpdateTimerRef.current);
    titleUpdateTimerRef.current = window.setTimeout(() => {
      if (source === "prompt") {
        setAddTextValue(value);
        flashAddTextBox();
      }
      onTitleChange(value.trim());
    }, ADD_TEXT_UPDATE_DELAY_MS);
  };

  const handleSidebarClose = (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    event.stopPropagation();
    onClose();
  };

  return (
    <aside
      ref={rightSidebarRef}
      className={styles.rightSidebar}
    >
      <div
        className={`${styles.rightSidebarBanner} ${
          textBoxClicked
            ? styles.rightSidebarBannerActive
            : ""
        }`}
      >
        <input
          type="text"
          aria-label="Event prompt"
          className={styles.rightSidebarTextBox}
          value={inputValue}
          autoFocus
          onChange={(event) => handleTitleInput(event.target.value, "prompt")}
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
          aria-label="Close sidebar"
          onClick={handleSidebarClose}
        >
          ×
        </button>
      </div>

      <div className={styles.rightSidebarBannerTwo}>
        <div
          className={styles.rightSidebarBannerTwoBookmark}
        />

        <VscSmiley
          className={styles.smiley}
          size={19}
        />

        <div
          className={styles.rightSidebarAddTextWrapper}
        >
          <input
            type="text"
            aria-label="Event title"
            value={addTextValue}
            placeholder="Add title"
            className={`${styles.rightSidebarAddTextBox} ${
              addTextFlash
                ? styles.rightSidebarAddTextBoxFlash
                : ""
            }`}
            onChange={(event) => handleTitleInput(event.target.value, "title")}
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

      <RightSidebarWidgetOne
        sidebarRef={rightSidebarRef}
      />
    </aside>
  );
};

export default RightSidebar;