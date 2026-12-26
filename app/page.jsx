"use client";

import { useEffect, useState } from "react";
import Briefing from "./briefing";

export default function Page() {
  const [attempt, setAttempt] = useState(0);
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/usage", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Usage request failed");
        const data = await response.json();
        if (!Array.isArray(data?.rows)) throw new Error("Invalid usage data");
        if (!controller.signal.aborted) setRows(data.rows);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [attempt]);

  if (rows?.length) return <Briefing rows={rows} />;

  const retry = () => {
    setFailed(false);
    setRows(null);
    setAttempt((n) => n + 1);
  };
  return (
    <main className="usage-status">
      <h1>Morning briefing</h1>
      <p role={failed ? "alert" : "status"}>
        {failed
          ? "Couldn’t load service usage."
          : rows
            ? "No usage records available."
            : "Loading service usage…"}
      </p>
      {(failed || rows) && (
        <button className="primary" onClick={retry}>
          Try again
        </button>
      )}
    </main>
  );
}
