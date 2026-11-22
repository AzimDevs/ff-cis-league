"use client";

import { useEffect, useState } from "react";
import { PageLoading } from "@/components/shared/PageLoading";

const INITIAL_LOADING_TIME = 650;

export function InitialPageLoading() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setVisible(false),
      INITIAL_LOADING_TIME,
    );
    return () => window.clearTimeout(timeout);
  }, []);

  return visible ? <PageLoading /> : null;
}
