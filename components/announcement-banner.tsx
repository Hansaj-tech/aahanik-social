"use client";

import { useState } from "react";
import { X, NoticeIcon } from '@/components/icons'
import { cn } from "@/lib/utils";
import { Button } from "@/components/base/buttons/button";
import { dismissAnnouncementAction } from "@/app/actions/announcements";
import type { Announcement } from "@/lib/dal/announcements";

/** Only ever passed the actor's unseen announcements — dismissal is tracked server-side
 * (users/{uid}/seenAnnouncements), so what's rendered on the first paint already matches
 * what stays after hydration; nothing here pops in or disappears on load. */
export function AnnouncementBanner({
  announcements,
}: {
  announcements: Announcement[];
}) {
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [closing, setClosing] = useState<string | null>(null);

  const visible = announcements.filter((a) => !dismissed.includes(a.id));

  const dismiss = (id: string) => {
    setClosing(id);
    dismissAnnouncementAction(id);
    setTimeout(() => setDismissed((d) => [...d, id]), 200); // after it has folded away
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
                <p className="flex-1 whitespace-pre-wrap text-body leading-relaxed">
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
