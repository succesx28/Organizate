"use client";

import { useEffect, useState } from "react";

export function useDebounced_Value<T>(value: T, delay_ms = 300): T {
  const [debounced, set_debounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => set_debounced(value), delay_ms);
    return () => clearTimeout(timer);
  }, [value, delay_ms]);
  return debounced;
}
