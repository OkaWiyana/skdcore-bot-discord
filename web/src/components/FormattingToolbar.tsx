import { useState } from "react";
import { cn } from "@/lib/utils";

const SYMBOL_SHELF = [
  "×",
  "÷",
  "±",
  "≤",
  "≥",
  "≠",
  "≈",
  "π",
  "√",
  "∞",
  "%",
  "°",
  "Δ",
  "∑",
  "∈",
  "∪",
  "∩",
  "→",
];

interface FormattingToolbarProps {
  onInsert: (before: string, after?: string, placeholder?: string) => void;
  className?: string;
}

export function FormattingToolbar({ onInsert, className }: FormattingToolbarProps) {
  const [showSymbols, setShowSymbols] = useState(false);

  const tools = [
    { label: "B", title: "Tebal", action: () => onInsert("**", "**", "teks") },
    { label: "I", title: "Miring", action: () => onInsert("*", "*", "teks") },
    { label: "U", title: "Garis bawah", action: () => onInsert("<u>", "</u>", "teks") },
    { label: "Pecahan", title: "Pecahan KaTeX", action: () => onInsert("$\\frac{", "}{b}$", "a") },
    { label: "Pangkat", title: "Pangkat", action: () => onInsert("^2", "", "") },
    { label: "Akar", title: "Akar kuadrat", action: () => onInsert("$\\sqrt{", "}$", "x") },
    {
      label: "Langkah =",
      title: "Persamaan sejajar",
      action: () => onInsert("\n[langkah]\n2x + 4 = 10\n2x = 6\nx = 3\n[/langkah]\n", "", ""),
    },
    {
      label: "Tabel",
      title: "Tabel Markdown",
      action: () =>
        onInsert("\n| Variabel | Nilai |\n| :--- | :---: |\n| X | 10 |\n| Y | 20 |\n", "", ""),
    },
    { label: "$$ Blok", title: "Rumus display", action: () => onInsert("\n$$\n", "\n$$\n", "\\frac{a}{b}") },
    { label: "> Catatan", title: "Kotak catatan", action: () => onInsert("\n> ", "", "Catatan penting") },
  ];

  return (
    <div className={cn("rounded-xl border border-border bg-muted/35 p-2 space-y-2", className)}>
      <div className="flex flex-wrap gap-1.5">
        {tools.map((tool) => (
          <button
            key={tool.label}
            type="button"
            title={tool.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={tool.action}
            className="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent cursor-pointer min-h-[32px]"
          >
            {tool.label}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setShowSymbols((s) => !s)}
          className={cn(
            "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer min-h-[32px]",
            showSymbols
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-accent",
          )}
        >
          Simbol {showSymbols ? "▲" : "▼"}
        </button>
      </div>

      {showSymbols && (
        <div className="flex flex-wrap gap-1 border-t border-border pt-2">
          {SYMBOL_SHELF.map((sym) => (
            <button
              key={sym}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onInsert(sym, "", "")}
              className="inline-flex size-8 items-center justify-center rounded border border-border bg-background text-sm hover:bg-accent cursor-pointer"
            >
              {sym}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
