
"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type Params } from "./api";

export function useFetch<T>(path: string | null, params?: Params) {
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: T; error?: string } | null>(null);

  // A new key means "fetch again": path, filters, or a manual reload.
  const key = path === null ? null : `${path}?${JSON.stringify(params ?? {})}#${tick}`;

  useEffect(() => {
    if (key === null || path === null) return;
    let cancelled = false;
    api<T>(path, { params })
      .then((data) => {
        if (!cancelled) setResult({ key, data });
      })
      .catch((e: unknown) => {
        if (!cancelled) setResult({ key, error: e instanceof Error ? e.message : "Something went wrong" });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return {
    data: result?.data,
    error: result && result.key === key ? result.error : undefined,
    loading: key !== null && result?.key !== key,
    reload,
  };
}