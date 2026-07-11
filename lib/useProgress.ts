"use client";

import { useState, useEffect, useCallback } from "react";
import type { Target, ItemStatus } from "./types";
import roles from "@/data/roles.json";

const LS_KEY = "skillgauge:targets";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(isoDate: string, n: number): string {
  const [y, m, day] = isoDate.split("-").map(Number);
  const d = new Date(y, m - 1, day + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysBetween(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const from = new Date(fy, fm - 1, fd);
  const to = new Date(ty, tm - 1, td);
  return Math.max(1, Math.round((to.getTime() - from.getTime()) / 86400000));
}

function buildScheduledDates(
  itemIds: string[],
  targetDeadline?: string
): Record<string, string> {
  const today = todayIso();
  const totalDays = targetDeadline ? daysBetween(today, targetDeadline) : 14;
  const spreadDays = Math.max(totalDays, itemIds.length);
  const step = spreadDays / itemIds.length;

  const scheduledDates: Record<string, string> = {};
  itemIds.forEach((id, i) => {
    scheduledDates[id] = addDays(today, Math.floor(i * step));
  });
  return scheduledDates;
}

function readFromStorage(): Target[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Target[];
  } catch {
    return [];
  }
}

function writeToStorage(targets: Target[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(targets));
  } catch {
    // localStorage unavailable (private mode quota, etc.) — silently ignore
  }
}

export function useProgress() {
  const [targets, setTargets] = useState<Target[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on first client render
  useEffect(() => {
    setTargets(readFromStorage());
    setHydrated(true);
  }, []);

  const addTarget = useCallback(
    (
      roleId: string,
      targetDeadline?: string,
      customData?: {
        company: string;
        role: string;
        skills: { itemId: string; skillName: string }[];
      }
    ) => {
      let company = "";
      let roleName = "";
      let itemIds: string[] = [];
      let customSkills: { itemId: string; skillName: string }[] | undefined;

      if (customData) {
        company = customData.company;
        roleName = customData.role;
        itemIds = customData.skills.map((s) => s.itemId);
        customSkills = customData.skills;
      } else {
        const role = roles.find((r) => r.roleId === roleId);
        if (!role) return;
        company = role.company;
        roleName = role.role;
        itemIds = role.skills.map((s) => s.itemId);
      }

      // Prevent duplicates
      const alreadyAdded = targets.some((t) => t.roleId === roleId);
      if (alreadyAdded) return;

      const scheduledDates = buildScheduledDates(itemIds, targetDeadline);

      const progress: Record<string, ItemStatus> = {};
      itemIds.forEach((id) => {
        progress[id] = "open";
      });

      const newTarget: Target = {
        roleId,
        company,
        role: roleName,
        customSkills,
        addedAt: todayIso(),
        targetDeadline,
        scheduledDates,
        progress,
      };

      setTargets((prev) => {
        const next = [...prev, newTarget];
        writeToStorage(next);
        return next;
      });
    },
    [targets]
  );


  const markVerified = useCallback((roleId: string, itemId: string) => {
    setTargets((prev) => {
      const next = prev.map((t) => {
        if (t.roleId !== roleId) return t;
        return {
          ...t,
          progress: { ...t.progress, [itemId]: "verified" as ItemStatus },
        };
      });
      writeToStorage(next);
      return next;
    });
  }, []);

  const removeTarget = useCallback((roleId: string) => {
    setTargets((prev) => {
      const next = prev.filter((t) => t.roleId !== roleId);
      writeToStorage(next);
      return next;
    });
  }, []);

  return { targets, hydrated, addTarget, markVerified, removeTarget };
}
