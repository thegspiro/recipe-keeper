"use client";

import { useState } from "react";

interface ErrorBoundaryProps {
  message?: string;
  retry?: () => void;
}

export function ErrorMessage({ message, retry }: ErrorBoundaryProps) {
  return (
    <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
      <div className="text-3xl mb-3">&#9888;&#65039;</div>
      <p className="text-gray-700 font-medium">{message || "Something went wrong"}</p>
      <p className="text-sm text-gray-500 mt-1">Please try again</p>
      {retry && (
        <button
          onClick={retry}
          className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function useFetch<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  return { data, setData, loading, error, load, retry: load };
}
