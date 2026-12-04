import type { Job, JobUrgency } from "@/lib/jobs/types";
import { isActiveJob } from "@/lib/jobs";
import { byDate, byNumber, matchesQuery } from "@/lib/dashboard/list";
import type { ToolbarOption } from "@/components/dashboard/ListToolbar";

export const JOB_TABS = ["yours", "open", "vendor", "client", "done", "cancelled"] as const;
export type JobTab = (typeof JOB_TABS)[number];

export const JOB_SORTS: ToolbarOption[] = [
  { value: "priority", label: "Needs you first" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "amount", label: "Biggest amount" },
  { value: "needed", label: "Needed soonest" },
];
export type JobSort = "priority" | "newest" | "oldest" | "amount" | "needed";
export const JOB_SORT_VALUES = JOB_SORTS.map((s) => s.value) as JobSort[];

const URGENCY_RANK: Record<JobUrgency, number> = { overdue: 0, soon: 1, normal: 2 };

export function jobInTab(job: Job, tab: JobTab): boolean {
  switch (tab) {
    case "yours":
      return isActiveJob(job) && job.actor === "admin";
    case "open":
      return isActiveJob(job) && job.stage !== "cancelled";
    case "vendor":
      return isActiveJob(job) && job.actor === "vendor";
    case "client":
      return isActiveJob(job) && job.actor === "client";
    case "done":
      return job.stage === "done";
    case "cancelled":
      return job.stage === "cancelled";
  }
}

export function jobMatches(job: Job, q: string) {
  return matchesQuery(q, job.reference, job.title, job.subtitle, job.clientName, job.vendorNames.join(" "), job.nextStep);
}

export function sortJobs(jobs: Job[], sort: JobSort): Job[] {
  const list = [...jobs];
  switch (sort) {
    case "newest":
      return list.sort(byDate((j) => j.createdAt));
    case "oldest":
      return list.sort(byDate((j) => j.createdAt, false));
    case "amount":
      return list.sort(byNumber((j) => j.clientAmount));
    case "needed":
      return list.sort((a, b) => {
        if (!a.neededBy && !b.neededBy) return a.createdAt.localeCompare(b.createdAt);
        if (!a.neededBy) return 1;
        if (!b.neededBy) return -1;
        return a.neededBy.localeCompare(b.neededBy);
      });
    case "priority":
    default:
      return list.sort((a, b) => {
        const turn = Number(b.actor === "admin") - Number(a.actor === "admin");
        if (turn) return turn;
        const urgency = URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency];
        if (urgency) return urgency;
        return a.createdAt.localeCompare(b.createdAt);
      });
  }
}

export function jobTabOptions(jobs: Job[], tabs: readonly JobTab[] = JOB_TABS): ToolbarOption[] {
  const labels: Record<JobTab, string> = {
    yours: "Your turn",
    open: "All open",
    vendor: "Waiting on vendor",
    client: "Waiting on client",
    done: "Done",
    cancelled: "Cancelled",
  };
  return tabs.map((tab) => ({ value: tab, label: labels[tab], count: jobs.filter((j) => jobInTab(j, tab)).length }));
}
