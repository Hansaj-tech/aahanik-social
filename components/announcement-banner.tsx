"use client";

import { useEffect, useState } from "react";
import { X, Megaphone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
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

  useEffect(() => {
    setDismissed(getDismissed());
  }, []);

  if (dismissed === null) return null;
  const visible = announcements.filter((a) => !dismissed.includes(a.id));

  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissed(next);
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
  };

  if (visible.length === 0) return null;

  return (
    <div className="flex flex-col">
      <AnimatePresence initial={false}>
        {visible.map((a, i) => (
          <motion.div
            key={a.id}
            className="overflow-hidden"
            initial={{ opacity: 0, transform: "translateY(-6px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={{
              opacity: 0,
              height: 0,
              transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
            }}
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className={i > 0 ? "pt-2" : undefined}>
              <div className="flex items-start gap-3 rounded-[20px] bg-ink px-4 py-3 text-white">
                <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-white/70" />
                <p className="flex-1 whitespace-pre-wrap text-[15px]">
                  {a.message}
                </p>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-mr-1 shrink-0 text-white/70 hover:bg-white/10 hover:text-white"
                  onClick={() => dismiss(a.id)}
                  aria-label="Dismiss announcement"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
