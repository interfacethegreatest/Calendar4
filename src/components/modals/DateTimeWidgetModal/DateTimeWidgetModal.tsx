import React, { ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./DateTimeWidgetModal.module.css";

type DateTimeModalPosition = {
  top: number;
  left: number;
};

type DateTimeWidgetModalProps = {
  isOpen: boolean;
  position: DateTimeModalPosition;
  modalRef: React.Ref<HTMLDivElement>;
  children?: ReactNode;
};

const DateTimeWidgetModal: React.FC<DateTimeWidgetModalProps> = ({
  isOpen,
  position,
  modalRef,
  children,
}) => {
  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      ref={modalRef}
      className={styles.dateTimeWidgetModal}
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
      role="dialog"
      aria-modal="false"
    >
      <div className={styles.dateTimeWidgetModalHeader}>
        <h5>Select Start Date</h5>
        <button
          type="button"
          className={styles.closeRightSidebarButton}
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          ×
        </button>
      </div>
    </div>,
    document.body
  );
};

export default DateTimeWidgetModal;