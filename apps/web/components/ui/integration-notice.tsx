import { cn } from "@/lib/utils";

export function IntegrationNotice({
  title,
  description,
  phase,
  className,
}: {
  title: string;
  description: string;
  phase: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div>
        <span className="font-semibold text-amber-100">{title}: </span>
        <span className="text-amber-200/90">{description}</span>
      </div>
      <span className="w-fit shrink-0 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-100">
        {phase}
      </span>
    </div>
  );
}
