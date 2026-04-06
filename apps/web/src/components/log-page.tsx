import { useEffect, useState } from "react";

export type LogEntry = {
  timestamp: number;
  source: "stdout" | "stderr";
  threadId: string;
  content: string;
};

type LogThread = {
  threadId: string;
};

export function LogPage() {
  const [threads, setThreads] = useState<LogThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoadingThreads, setIsLoadingThreads] = useState(false);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoadingThreads(true);
    fetch("/api/logs")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch log threads");
        return res.json();
      })
      .then((data) => {
        setThreads(data.threads ?? []);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setIsLoadingThreads(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedThreadId) {
      setLogs([]);
      return;
    }

    setIsLoadingLogs(true);
    fetch(`/api/logs/${encodeURIComponent(selectedThreadId)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch logs");
        return res.json();
      })
      .then((data) => {
        setLogs(data.logs ?? []);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setIsLoadingLogs(false);
      });
  }, [selectedThreadId]);

  const handleBack = () => {
    window.history.pushState(null, "", "/");
    window.location.reload();
  };

  return (
    <div className="log-page">
      <div className="log-page__header">
        <button className="log-page__back" type="button" onClick={handleBack}>
          ← Back
        </button>
        <h2 className="log-page__title">Logs</h2>
      </div>

      {error && <div className="log-page__error">{error}</div>}

      <div className="log-page__content">
        <aside className="log-page__sidebar">
          <h3 className="log-page__sidebar-title">Threads</h3>
          {isLoadingThreads ? (
            <p className="log-page__loading">Loading...</p>
          ) : threads.length === 0 ? (
            <p className="log-page__empty">No log threads</p>
          ) : (
            <ul className="log-page__thread-list">
              {threads.map((thread) => (
                <li key={thread.threadId}>
                  <button
                    className={`log-page__thread-row ${
                      thread.threadId === selectedThreadId ? "log-page__thread-row--active" : ""
                    }`}
                    type="button"
                    onClick={() => setSelectedThreadId(thread.threadId)}
                  >
                    {thread.threadId}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <main className="log-page__main">
          {!selectedThreadId ? (
            <p className="log-page__placeholder">Select a thread to view logs</p>
          ) : isLoadingLogs ? (
            <p className="log-page__loading">Loading logs...</p>
          ) : logs.length === 0 ? (
            <p className="log-page__empty">No logs for this thread</p>
          ) : (
            <pre className="log-page__logs">
              {logs.map((log, index) => (
                <div key={index} className={`log-page__entry log-page__entry--${log.source}`}>
                  <span className="log-page__timestamp">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <span className="log-page__source">[{log.source}]</span>
                  <span className="log-page__content">{log.content}</span>
                </div>
              ))}
            </pre>
          )}
        </main>
      </div>
    </div>
  );
}
