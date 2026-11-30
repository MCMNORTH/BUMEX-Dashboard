import type { ReportType } from "@/types/report";
import { ModernSelect } from "@/components/ui/modern-select";
import { REPORT_TITLES } from "@/lib/reports/words";

// The templates' names, FR / EN, are the reports' own titles (lib/reports/words.ts): « mission », never "project".
const labels = Object.fromEntries(Object.entries(REPORT_TITLES).map(([type, [, en]]) => [type, en])) as Record<ReportType, string>;
const frenchLabels = Object.fromEntries(Object.entries(REPORT_TITLES).map(([type, [fr]]) => [type, fr])) as Record<ReportType, string>;

export function ReportTypeSelector({
  allowedTypes,
  value,
  isFr = false,
}: {
  allowedTypes: ReportType[];
  value: ReportType;
  isFr?: boolean;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor="report-type" className="text-sm font-medium">{isFr ? "Type de rapport" : "Report type"}</label>
      <ModernSelect
        id="report-type"
        name="type"
        defaultValue={value}
        options={allowedTypes.map((type) => ({
          value: type,
          label: isFr ? frenchLabels[type] : labels[type],
        }))}
      />
    </div>
  );
}

export { labels as reportTypeLabels, frenchLabels as frenchReportTypeLabels };
