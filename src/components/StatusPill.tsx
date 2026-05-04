import type { TicketStatus } from "../types";

type StatusPillProps = {
  status: TicketStatus | string;
};

const labels: Record<string, string> = {
  waiting: "Waiting",
  called: "Called",
  in_service: "In Service",
  held: "Held",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled"
};

export function StatusPill({ status }: StatusPillProps) {
  return <span className={`statusPill ${status}`}>{labels[status] || status}</span>;
}
