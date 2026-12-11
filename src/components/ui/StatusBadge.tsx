import { STATUS_LABELS, type ItemStatus } from "@/lib/constants";

export function StatusBadge({ status }: { status: ItemStatus }) {
  const cfg = STATUS_LABELS[status] ?? STATUS_LABELS.found;
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-semibold leading-[18px] ${cfg.bg} ${cfg.text}`}
    >
      {cfg.label}
    </span>
  );
}
