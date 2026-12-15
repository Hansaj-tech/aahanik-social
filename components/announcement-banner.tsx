"use client";

import { useEffect, useState } from "react";
import { X, NoticeIcon } from '@/components/icons'
import { cn } from "@/lib/utils";
import { Button } from "@/components/base/buttons/button";
import type { Announcement } from "@/lib/dal/announcements";

const DISMISSED_KEY = "dismissed-announcements";

function getDismissed(): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(DISMISSED_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function AnnouncementBanner({
  announcements,
}: {
  announcements: Announcement[];
}) {
  const [dismissed, setDismissed] = useState<string[] | null>(null);
  const [closing, setClosing] = useState<string | null>(null);

  useEffect(() => {
    setDismissed(getDismissed());
  }, []);

  if (dismissed === null) return null;
  const visible = announcements.filter((a) => !dismissed.includes(a.id));

  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    setClosing(id);
    setTimeout(() => setDismissed(next), 200); // after it has folded away
  };

  if (visible.length === 0) return null;

  return (
    <div className="flex flex-col">
        {visible.map((a, i) => (
          <div
            key={a.id}
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-200 ease-[var(--ease-out)] motion-reduce:transition-none",
              closing === a.id ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]",
            )}
          >
            <div className={cn("min-h-0 overflow-hidden", i > 0 && "pt-2")}>
              <div className="flex items-start gap-3 rounded-2xl bg-genda-soft px-4 py-3 text-ink">
                <NoticeIcon className="mt-1 h-5 w-5 shrink-0 text-genda-deep" />
                <p className="flex-1 whitespace-pre-wrap text-body">
                  {a.message}
                </p>
                <Button
                  color="tertiary"
                  size="sm"
                  className="-mr-1 shrink-0 hover:bg-genda/20"
                  onPress={() => dismiss(a.id)}
                  aria-label="Dismiss announcement" iconLeading={X} />
              </div>
            </div>
          </div>
        ))}
    </div>
  );
}
