"use client";

import { Download } from "lucide-react";
import { Button } from "./ui/button";

interface CsvExportButtonProps {
  data: Record<string, string | number | null | undefined>[];
  filename: string;
  label?: string;
}

export function CsvExportButton({ data, filename, label = "Download CSV" }: CsvExportButtonProps) {
  const handleExport = () => {
    if (!data.length) return;
    const headers = Object.keys(data[0]);
    const rows = data.map((row) =>
      headers.map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Button variant="outline" size="sm" onClick={handleExport} className="gap-2 dark:border-slate-600 dark:text-gray-200 dark:hover:bg-slate-700">
      <Download className="w-4 h-4" />
      {label}
    </Button>
  );
}
