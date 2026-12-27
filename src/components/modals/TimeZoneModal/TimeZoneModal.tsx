"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import styles from "./TimeZoneModal.module.css";

export type TimeZoneSettings = { separate: boolean; start: string; end: string };
type Props = {
  isOpen: boolean;
  anchorRef: RefObject<HTMLButtonElement | null>;
  sidebarRef: RefObject<HTMLElement | null>;
  value: TimeZoneSettings;
  startDate: Date | null;
  endDate: Date | null;
  onClose: () => void;
  onSave: (value: TimeZoneSettings) => void;
};

function zoneOptions(date: Date | null, selected: string) {
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: "timeZone") => string[] };
  const names = intl.supportedValuesOf?.("timeZone") ?? ["Europe/London", "Europe/Paris", "America/New_York", "America/Los_Angeles", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
  return [...new Set(["UTC", selected, ...names])].sort().map(zone => {
    const offset = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(date ?? new Date()).find(p => p.type === "timeZoneName")?.value ?? "GMT";
    return { zone, label: `(${offset}) ${zone}` };
  });
}

export default function TimeZoneModal(props: Props) {
  // Mount a fresh draft on each opening; closing discards unsaved changes.
  return props.isOpen ? <OpenTimeZoneModal {...props} /> : null;
}

function OpenTimeZoneModal({ anchorRef, sidebarRef, value, startDate, endDate, onClose, onSave }: Props) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(value);
  const [position, setPosition] = useState({ top: 8, left: 8 });
  const startOptions = useMemo(() => zoneOptions(startDate, draft.start), [startDate, draft.start]);
  const endOptions = useMemo(() => zoneOptions(endDate, draft.end), [endDate, draft.end]);
  const changed = draft.separate !== value.separate || draft.start !== value.start || (draft.separate && draft.end !== value.end);

  useLayoutEffect(() => {
    function place() {
      const anchor = anchorRef.current?.getBoundingClientRect();
      const sidebar = sidebarRef.current?.getBoundingClientRect();
      const rect = panel.current?.getBoundingClientRect();
      if (!anchor || !rect) return;
      setPosition({
        left: Math.max(8, Math.min((sidebar?.left ?? anchor.left) - rect.width - 2, window.innerWidth - rect.width - 8)),
        top: Math.max(8, Math.min(anchor.top - 20, window.innerHeight - rect.height - 8)),
      });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [anchorRef, sidebarRef, draft.separate]);

  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !anchorRef.current?.contains(event.target)) onClose();
    }
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") { event.preventDefault(); onClose(); anchorRef.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", key); };
  }, [anchorRef, onClose]);

  return createPortal(
    <div ref={panel} tabIndex={-1} role="dialog" aria-labelledby={`${id}-title`} className={styles.panel} style={position}>
      <header className={styles.header}>
        <h2 id={`${id}-title`}>Select Timezone</h2>
        <button type="button" aria-label="Close timezone selector" onClick={() => { onClose(); anchorRef.current?.focus(); }}>×</button>
      </header>
      <label className={styles.toggle}>
        <input type="checkbox" checked={draft.separate} onChange={e => setDraft(d => ({ ...d, separate: e.target.checked, end: e.target.checked ? d.start : d.end }))} />
        Use separate start and end time zone
      </label>
      <label className={styles.field}>
        <span>Event start time zone</span>
        <select value={draft.start} onChange={e => setDraft(d => ({ ...d, start: e.target.value }))}>
          {startOptions.map(o => <option key={o.zone} value={o.zone}>{o.label}</option>)}
        </select>
      </label>
      {draft.separate && <label className={styles.field}>
        <span>Event end time zone</span>
        <select value={draft.end} onChange={e => setDraft(d => ({ ...d, end: e.target.value }))}>
          {endOptions.map(o => <option key={o.zone} value={o.zone}>{o.label}</option>)}
        </select>
      </label>}
      <button className={styles.save} type="button" disabled={!changed} onClick={() => { onSave({ ...draft, end: draft.separate ? draft.end : draft.start }); anchorRef.current?.focus(); }}>
        Save <span aria-hidden="true">✓</span>
      </button>
    </div>, document.body
  );
}
