"use client";

import { useState, useEffect, useCallback, useRef } from "react";

interface CookingTimerProps {
  initialMinutes: number;
  label: string;
}

export default function CookingTimer({ initialMinutes, label }: CookingTimerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(initialMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [hasFinished, setHasFinished] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const reset = useCallback(() => {
    setSecondsLeft(initialMinutes * 60);
    setIsRunning(false);
    setHasFinished(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, [initialMinutes]);

  useEffect(() => {
    if (isRunning && secondsLeft > 0) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            setHasFinished(true);
            // Try to play a notification
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("Timer Done!", { body: `${label} timer has finished.` });
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, secondsLeft, label]);

  const requestNotificationPermission = () => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  };

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => {
          setIsOpen(true);
          requestNotificationPermission();
        }}
        className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-emerald-50 text-emerald-700 rounded-md hover:bg-emerald-100 transition-colors"
        title={`Start ${initialMinutes} min timer`}
      >
        <span>&#9202;</span> {initialMinutes}m
      </button>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-mono ${
      hasFinished ? "bg-red-100 text-red-800 animate-pulse" : "bg-emerald-50 text-emerald-800"
    }`}>
      <span className="font-bold tabular-nums">{formatTime(secondsLeft)}</span>
      <span className="text-xs font-sans opacity-70">{label}</span>
      <div className="flex gap-1">
        {!isRunning && !hasFinished && (
          <button onClick={() => setIsRunning(true)} className="hover:opacity-70" title="Start">&#9654;</button>
        )}
        {isRunning && (
          <button onClick={() => setIsRunning(false)} className="hover:opacity-70" title="Pause">&#9646;&#9646;</button>
        )}
        <button onClick={reset} className="hover:opacity-70" title="Reset">&#8635;</button>
        <button onClick={() => { reset(); setIsOpen(false); }} className="hover:opacity-70 text-gray-400" title="Close">&times;</button>
      </div>
    </div>
  );
}
