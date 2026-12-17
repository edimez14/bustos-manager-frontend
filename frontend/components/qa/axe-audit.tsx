"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function AxeAudit() {
  const path = usePathname();
  const [report, setReport] = useState("");
  useEffect(() => {
    let disposed = false;
    let running = false;
    let timer: ReturnType<typeof setTimeout>;
    async function audit() {
      if (disposed || running) return;
      running = true;
      try {
        const axe = await import("axe-core");
        const result = await axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
          resultTypes: ["violations", "incomplete"],
        });
        const summarize = (rule: typeof result.violations[number]) => ({
          id: rule.id, impact: rule.impact, targets: rule.nodes.map(({ target }) => target),
        });
        if (!disposed) setReport(JSON.stringify({ path, width: window.innerWidth,
          violations: result.violations.map(summarize), incomplete: result.incomplete.map(summarize) }));
      } finally {
        running = false;
      }
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(() => void audit(), 300);
    }
    document.addEventListener("toggle", schedule, true);
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("toggle", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [path]);

  return <script type="application/json" data-qa-axe>{report.replaceAll("<", "\\u003c")}</script>;
}
