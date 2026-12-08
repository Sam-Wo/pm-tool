// Links the app to a workbook on disk through the File System Access API:
// read on link, re-read when the file changes underneath us, write back when
// the app's state changes.
//
// The handle is deliberately not persisted. A reload means clicking
// "Link Excel File" again, which is the price of not holding a long-lived
// read/write grant on someone's drive across sessions.

import { useCallback, useEffect, useRef, useState } from "react";
import { mergeIntoWorkbook, readWorkbook } from "./excel.js";

/**
 * The File System Access API is restricted to secure contexts, so it is absent
 * over file:// and on Safari/Firefox. Timeline hides the link button when this
 * is false; Import and Export still work everywhere.
 */
export const FILE_SYSTEM_ACCESS_SUPPORTED =
  typeof window !== "undefined" && typeof window.showOpenFilePicker === "function";

const POLL_INTERVAL_MS = 2000;
const WRITE_DEBOUNCE_MS = 700;

// How long after an import we keep suppressing write-back. The write effect
// clears the flag on its first run; this is the backstop for the case where
// the import changed nothing and that effect never fires.
const SUPPRESS_WRITE_MS = 1500;

// An Excel-for-Windows lock surfaces under several names depending on browser.
const LOCKED_FILE_PATTERN = /lock|denied|NotAllowed|NoModificationAllowed/i;

function messageOf(error) {
  return error?.message || String(error);
}

export default function useExcelLink({ stages, subitems, milestones, applyData }) {
  // The ids a workbook row may legitimately name. Held in a ref because the poll
  // and the file picker are set up once per link and must see the current stages,
  // not the ones that existed when the link was made.
  const stageIdsRef = useRef(stages.map((stage) => stage.id));
  stageIdsRef.current = stages.map((stage) => stage.id);

  const fileHandle = useRef(null);
  const lastModified = useRef(0);
  // Set while applying data that came *from* the file, so the resulting state
  // change does not immediately get written straight back to it.
  const skipNextWrite = useRef(false);
  // Guards against a poll and a write-back overlapping on the same handle.
  const busy = useRef(false);

  const [linkedName, setLinkedName] = useState(null);
  const [lastSync, setLastSync] = useState(null);
  const [error, setError] = useState(null);

  const applyIncoming = useCallback(
    (data) => {
      if (!data || (!data.stages && !data.subitems && !data.milestones)) {
        setError("No usable 'Stages', 'Activities', or 'Milestones' sheet found in that file.");
        return false;
      }
      skipNextWrite.current = true;
      setError(null);
      applyData(data);
      setTimeout(() => {
        skipNextWrite.current = false;
      }, SUPPRESS_WRITE_MS);
      return true;
    },
    [applyData]
  );

  const readFromHandle = useCallback(
    async (handle) => {
      const file = await handle.getFile();
      lastModified.current = file.lastModified;
      const applied = applyIncoming(
        readWorkbook(await file.arrayBuffer(), stageIdsRef.current)
      );
      if (applied) setLastSync(new Date());
      return applied;
    },
    [applyIncoming]
  );

  const link = useCallback(async () => {
    if (!FILE_SYSTEM_ACCESS_SUPPORTED) return;
    try {
      const [handle] = await window.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: "Excel workbook",
            accept: {
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
            },
          },
        ],
      });
      if ((await handle.requestPermission({ mode: "readwrite" })) !== "granted") {
        setError("Read/write permission was not granted for that file.");
        return;
      }
      fileHandle.current = handle;
      setLinkedName(handle.name);
      await readFromHandle(handle);
    } catch (err) {
      // Dismissing the file picker is not an error worth reporting.
      if (err && err.name === "AbortError") return;
      setError(messageOf(err));
    }
  }, [readFromHandle]);

  const unlink = useCallback(() => {
    fileHandle.current = null;
    lastModified.current = 0;
    setLinkedName(null);
    setLastSync(null);
    setError(null);
  }, []);

  /** One-shot import from a <input type="file"> File. No handle, no write-back. */
  const importFile = useCallback(
    async (file) => {
      if (!file) return;
      try {
        const buffer = await file.arrayBuffer();
        if (applyIncoming(readWorkbook(buffer, stageIdsRef.current))) setLastSync(new Date());
      } catch (err) {
        setError(messageOf(err));
      }
    },
    [applyIncoming]
  );

  // Poll the linked file and re-read it whenever it changes on disk.
  useEffect(() => {
    if (!linkedName) return;
    const timer = setInterval(async () => {
      const handle = fileHandle.current;
      if (!handle || busy.current) return;
      busy.current = true;
      try {
        const file = await handle.getFile();
        if (file.lastModified !== lastModified.current) await readFromHandle(handle);
      } catch (err) {
        setError(messageOf(err));
      } finally {
        busy.current = false;
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [linkedName, readFromHandle]);

  // Debounced write-back of the current state into the linked file.
  useEffect(() => {
    if (!linkedName || !fileHandle.current) return;
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    const timer = setTimeout(async () => {
      const handle = fileHandle.current;
      if (!handle) return;
      busy.current = true;
      try {
        const existing = await (await handle.getFile()).arrayBuffer();
        const merged = mergeIntoWorkbook(existing, stages, subitems, milestones);
        const writable = await handle.createWritable();
        await writable.write(new Blob([merged]));
        await writable.close();
        // Our own write bumps lastModified; record it so the poll does not
        // read the file straight back in.
        lastModified.current = (await handle.getFile()).lastModified;
        setLastSync(new Date());
        setError(null);
      } catch (err) {
        setError(
          LOCKED_FILE_PATTERN.test(`${err?.name} ${err?.message}`)
            ? `Could not write ${handle.name}. If it is open in Excel, close it and edit again.`
            : messageOf(err)
        );
      } finally {
        busy.current = false;
      }
    }, WRITE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [stages, subitems, milestones, linkedName]);

  return {
    supported: FILE_SYSTEM_ACCESS_SUPPORTED,
    linkedName,
    lastSync,
    error,
    link,
    unlink,
    importFile,
  };
}

export { useExcelLink };
