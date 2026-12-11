"use client";
import { useEffect } from "react";
import { markActive } from "@/lib/activity";
import { today } from "@/lib/tools/store";

/** Notes that today counts towards "This week" on the dashboard. Shows nothing. */
export function MarkActive() {
  useEffect(() => markActive(today()), []);
  return null;
}
