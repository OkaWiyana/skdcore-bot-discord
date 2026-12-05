import { useEffect, useMemo, useRef, useState } from "react";
import { mergeAttributes, Node } from "@tiptap/core";
import { TableKit } from "@tiptap/extension-table";
import {
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  type NodeViewProps,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import katex from "katex";
import {
  Bold,
  Divide,
  Italic,
  List,
  ListOrdered,
  Plus,
  Quote,
  Radical,
  Superscript,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
} from "lucide-react";
import { RichMath } from "@/components/RichMath";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { storageTextToEditorHtml, tiptapJsonToStorageText } from "@/lib/editorCodec";
import { cn } from "@/lib/utils";

const QUICK_SYMBOLS = ["×", "÷", "±", "≤", "≥", "≠", "≈", "²", "³", "π", "√", "%", "°", "→"];

type FormulaKind = "fraction" | "power" | "root" | "raw";

interface MathEditRequest {
  pos?: number;
  initialTex: string;
  initialDisplay: boolean;
  defaultTab: FormulaKind;
}

interface StepsEditRequest {
  pos?: number;
  initialLines: string[];
}

type ModalBus = {
  openMathModal: (req: MathEditRequest) => void;
  openStepsModal: (req: StepsEditRequest) => void;
};

function renderSafeKatexHtml(tex: string, displayMode = false): string {
  try {
    return katex.renderToString(tex.trim() || "?", {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      output: "htmlAndMathml",
    });
  } catch {
    return tex;
  }
}

function InlineMathView({ node, getPos, editor }: NodeViewProps) {
  const tex = String(node.attrs.tex ?? "");
  const display = Boolean(node.attrs.display);
  const html = useMemo(() => renderSafeKatexHtml(tex, display), [tex, display]);

  return (
    <NodeViewWrapper
      as={display ? "div" : "span"}
      className={cn(
        display
          ? "my-2 flex justify-center rounded-lg border border-border/70 bg-muted/40 py-2 px-3 cursor-pointer hover:border-primary/50"
          : "inline-flex items-center align-middle mx-0.5 rounded px-1 py-0.5 bg-primary/8 border border-primary/20 cursor-pointer hover:bg-primary/15",
      )}
      title="Klik untuk mengubah"
      onClick={(e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const bus = (editor.storage as unknown as { modalBus?: ModalBus }).modalBus;
        if (bus && typeof getPos === "function") {
          bus.openMathModal({
            pos: getPos(),
            initialTex: tex,
            initialDisplay: display,
            defaultTab: "fraction",
          });
        }
      }}
    >
      <span
        contentEditable={false}
        className="select-none pointer-events-none"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </NodeViewWrapper>
  );
}

function StepsBlockView({ node, getPos, editor }: NodeViewProps) {
  const lines = Array.isArray(node.attrs.lines) ? (node.attrs.lines as string[]) : [];
  const rawSteps = `[langkah]\n${lines.join("\n")}\n[/langkah]`;

  return (
    <NodeViewWrapper className="my-2.5 group relative">
      <div
        contentEditable={false}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const bus = (editor.storage as unknown as { modalBus?: ModalBus }).modalBus;
          if (bus && typeof getPos === "function") {
            bus.openStepsModal({
              pos: getPos(),
              initialLines: lines,
            });
          }
        }}
        title="Klik untuk mengedit langkah hitungan"
        className="rounded-xl border border-border bg-muted/35 p-2.5 cursor-pointer hover:border-primary/50 transition-colors"
      >
        <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
          <span>Langkah Hitungan (=)</span>
          <span className="text-primary">Klik untuk ubah</span>
        </div>
        <RichMath text={rawSteps} className="text-sm pointer-events-none" />
      </div>
    </NodeViewWrapper>
  );
}

const InlineMathExtension = Node.create({
  name: "inlineMath",
  group: "inline",
  inline: true,
  atom: true,

  addAttributes() {
    return {
      tex: { default: "" },
      display: { default: false },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-inline-math="true"]',
        getAttrs: (el) => {
          const dom = el as HTMLElement;
          return {
            tex: dom.getAttribute("data-tex") ?? "",
            display: dom.getAttribute("data-display") === "true",
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-inline-math": "true",
        "data-tex": HTMLAttributes.tex,
        "data-display": HTMLAttributes.display ? "true" : "false",
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(InlineMathView);
  },
});

const StepsBlockExtension = Node.create({
  name: "stepsBlock",
  group: "block",
  atom: true,

  addAttributes() {
    return {
      lines: { default: [] },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-steps-block="true"]',
        getAttrs: (el) => {
          const dom = el as HTMLElement;
          const raw = dom.getAttribute("data-lines") ?? "[]";
          try {
            const parsed = JSON.parse(raw);
            return { lines: Array.isArray(parsed) ? parsed : [] };
          } catch {
            return { lines: [] };
          }
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-steps-block": "true",
        "data-lines": JSON.stringify(HTMLAttributes.lines ?? []),
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(StepsBlockView);
  },
});

export interface WordEditorProps {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  minHeightClass?: string;
  ariaLabel?: string;
}

export function WordEditor({
  id,
  value,
  onChange,
  placeholder = "Tulis teks di sini...",
  minHeightClass = "min-h-[170px]",
  ariaLabel,
}: WordEditorProps) {
  const lastSerializedRef = useRef<string>(value);
  const [symbolsOpen, setSymbolsOpen] = useState(false);
  const [tableMenuOpen, setTableMenuOpen] = useState(false);
  const [tableSize, setTableSize] = useState<{ rows: number; cols: number }>({ rows: 3, cols: 3 });

  // Visual Math Builder state (all inputs start empty with placeholders)
  const [mathModal, setMathModal] = useState<MathEditRequest | null>(null);
  const [mathTab, setMathTab] = useState<FormulaKind>("fraction");
  const [fracWhole, setFracWhole] = useState("");
  const [fracTop, setFracTop] = useState("");
  const [fracBottom, setFracBottom] = useState("");
  const [powBase, setPowBase] = useState("");
  const [powExp, setPowExp] = useState("");
  const [rootDegree, setRootDegree] = useState("");
  const [rootInner, setRootInner] = useState("");
  const [rawFallbackTex, setRawFallbackTex] = useState("");
  const [mathDisplay, setMathDisplay] = useState(false);

  // Visual Steps Builder state
  const [stepsModal, setStepsModal] = useState<StepsEditRequest | null>(null);
  const [stepRows, setStepRows] = useState<Array<{ lhs: string; rhs: string }>>([
    { lhs: "", rhs: "" },
    { lhs: "", rhs: "" },
  ]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      TableKit.configure({
        table: { resizable: false },
      }),
      InlineMathExtension,
      StepsBlockExtension,
    ],
    content: storageTextToEditorHtml(value),
    editorProps: {
      attributes: {
        id: id ?? "",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": ariaLabel ?? placeholder,
        class: "p-3.5 outline-none",
      },
    },
    onUpdate({ editor: ed }) {
      const serialized = tiptapJsonToStorageText(ed.getJSON());
      lastSerializedRef.current = serialized;
      onChange(serialized);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const bus: ModalBus = {
      openMathModal: (req) => {
        const clean = req.initialTex.trim();
        setMathDisplay(req.initialDisplay);
        setRawFallbackTex(clean);

        const fracMatch = /^(?:([A-Za-z0-9+-]+)\s*)?\\frac\{([^{}]+)\}\{([^{}]+)\}$/.exec(clean);
        const sqrtMatch = /^\\sqrt(?:\[([^\[\]]+)\])?\{([^{}]+)\}$/.exec(clean);
        const powMatch = /^([^{}\^]+)\^\{?([^{}]+)\}?$/.exec(clean);

        if (fracMatch) {
          setFracWhole(fracMatch[1] ?? "");
          setFracTop(fracMatch[2]);
          setFracBottom(fracMatch[3]);
          setMathTab("fraction");
        } else if (sqrtMatch) {
          setRootDegree(sqrtMatch[1] ?? "");
          setRootInner(sqrtMatch[2]);
          setMathTab("root");
        } else if (powMatch) {
          setPowBase(powMatch[1].trim());
          setPowExp(powMatch[2].trim());
          setMathTab("power");
        } else if (clean && req.pos !== undefined) {
          setMathTab("raw");
        } else {
          setFracWhole("");
          setFracTop("");
          setFracBottom("");
          setPowBase("");
          setPowExp("");
          setRootDegree("");
          setRootInner("");
          setMathTab(req.defaultTab);
        }

        setMathModal(req);
      },
      openStepsModal: (req) => {
        const parsedRows = req.initialLines.map((line) => {
          const eq = line.indexOf("=");
          if (eq > -1) {
            return {
              lhs: line.slice(0, eq).trim(),
              rhs: line.slice(eq + 1).trim(),
            };
          }
          return { lhs: "", rhs: line.trim() };
        });
        setStepRows(
          parsedRows.length > 0
            ? parsedRows
            : [
                { lhs: "", rhs: "" },
                { lhs: "", rhs: "" },
              ],
        );
        setStepsModal(req);
      },
    };
    (editor.storage as unknown as { modalBus?: ModalBus }).modalBus = bus;
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    if (value === lastSerializedRef.current) return;
    lastSerializedRef.current = value;
    editor.commands.setContent(storageTextToEditorHtml(value), { emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    if (!editor) return;
    const firstP = editor.view.dom.querySelector("p");
    if (firstP) {
      firstP.setAttribute("data-placeholder", placeholder);
    }
  });

  const computedTex = useMemo(() => {
    if (mathTab === "fraction") {
      const whole = fracWhole.trim();
      const top = fracTop.trim();
      const bottom = fracBottom.trim();
      if (!top || !bottom) return "";
      return whole ? `${whole} \\frac{${top}}{${bottom}}` : `\\frac{${top}}{${bottom}}`;
    }
    if (mathTab === "power") {
      const base = powBase.trim();
      const exp = powExp.trim();
      if (!base || !exp) return "";
      return `${base}^{${exp}}`;
    }
    if (mathTab === "root") {
      const deg = rootDegree.trim();
      const inner = rootInner.trim();
      if (!inner) return "";
      return deg ? `\\sqrt[${deg}]{${inner}}` : `\\sqrt{${inner}}`;
    }
    return rawFallbackTex.trim();
  }, [mathTab, fracWhole, fracTop, fracBottom, powBase, powExp, rootDegree, rootInner, rawFallbackTex]);

  function openNewBuilder(kind: "fraction" | "power" | "root") {
    setFracWhole("");
    setFracTop("");
    setFracBottom("");
    setPowBase("");
    setPowExp("");
    setRootDegree("");
    setRootInner("");
    setMathDisplay(false);
    setMathTab(kind);
    setMathModal({ initialTex: "", initialDisplay: false, defaultTab: kind });
  }

  function handleSaveMath() {
    if (!editor || !computedTex) return;
    if (mathModal?.pos !== undefined) {
      editor
        .chain()
        .focus()
        .command(({ tr }) => {
          tr.setNodeMarkup(mathModal.pos!, undefined, {
            tex: computedTex,
            display: mathDisplay,
          });
          return true;
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "inlineMath",
          attrs: { tex: computedTex, display: mathDisplay },
        })
        .run();
    }
    setMathModal(null);
  }

  function handleDeleteMath() {
    if (!editor || mathModal?.pos === undefined) return;
    editor
      .chain()
      .focus()
      .deleteRange({ from: mathModal.pos, to: mathModal.pos + 1 })
      .run();
    setMathModal(null);
  }

  function handleSaveSteps() {
    if (!editor) return;
    const lines = stepRows
      .map((r) => {
        const l = r.lhs.trim();
        const rhs = r.rhs.trim();
        if (!l && !rhs) return "";
        return l ? `${l} = ${rhs}` : rhs;
      })
      .filter(Boolean);

    if (lines.length === 0) {
      setStepsModal(null);
      return;
    }

    if (stepsModal?.pos !== undefined) {
      editor
        .chain()
        .focus()
        .command(({ tr }) => {
          tr.setNodeMarkup(stepsModal.pos!, undefined, { lines });
          return true;
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "stepsBlock",
          attrs: { lines },
        })
        .run();
    }
    setStepsModal(null);
  }

  function handleDeleteSteps() {
    if (!editor || stepsModal?.pos === undefined) return;
    editor
      .chain()
      .focus()
      .deleteRange({ from: stepsModal.pos, to: stepsModal.pos + 1 })
      .run();
    setStepsModal(null);
  }

  const inTable = editor?.isActive("table") ?? false;

  const activeTableHasHeader = (() => {
    if (!editor || !inTable) return false;
    const { $from } = editor.state.selection;
    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      if (node.type.name === "table") {
        const firstRow = node.firstChild;
        if (!firstRow) return false;
        let hasTh = false;
        firstRow.forEach((cell) => {
          if (cell.type.name === "tableHeader") hasTh = true;
        });
        return hasTh;
      }
    }
    return false;
  })();

  return (
    <div className="rounded-xl border border-input bg-card shadow-2xs overflow-hidden focus-within:ring-2 focus-within:ring-ring focus-within:border-ring">
      {/* Word-style Clean Toolbar */}
      <div className="border-b border-border bg-muted/40 px-2.5 py-2 space-y-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            title="Tebal"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-md border text-xs font-medium cursor-pointer",
              editor?.isActive("bold")
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            <Bold className="size-3.5" />
          </button>
          <button
            type="button"
            title="Miring"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-md border text-xs font-medium cursor-pointer",
              editor?.isActive("italic")
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            <Italic className="size-3.5" />
          </button>
          <button
            type="button"
            title="Garis Bawah"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-md border text-xs font-medium cursor-pointer",
              editor?.isActive("underline")
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            <UnderlineIcon className="size-3.5" />
          </button>

          <span className="mx-1 h-5 w-px bg-border" />

          <button
            type="button"
            title="Daftar Poin"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-md border text-xs cursor-pointer",
              editor?.isActive("bulletList")
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            <List className="size-3.5" />
          </button>
          <button
            type="button"
            title="Daftar Angka"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-md border text-xs cursor-pointer",
              editor?.isActive("orderedList")
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            <ListOrdered className="size-3.5" />
          </button>
          <button
            type="button"
            title="Kotak Catatan"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-md border text-xs cursor-pointer",
              editor?.isActive("blockquote")
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            <Quote className="size-3.5" />
          </button>

          <span className="mx-1 h-5 w-px bg-border" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => openNewBuilder("fraction")}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-accent cursor-pointer"
          >
            <Divide className="size-3.5 text-primary" />
            Pecahan
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => openNewBuilder("power")}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-accent cursor-pointer"
          >
            <Superscript className="size-3.5 text-primary" />
            Pangkat
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => openNewBuilder("root")}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-accent cursor-pointer"
          >
            <Radical className="size-3.5 text-primary" />
            Akar
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setStepRows([
                { lhs: "", rhs: "" },
                { lhs: "", rhs: "" },
              ]);
              setStepsModal({ initialLines: [] });
            }}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-accent cursor-pointer"
          >
            Langkah (=)
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setTableMenuOpen((v) => !v);
              setSymbolsOpen(false);
            }}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium cursor-pointer",
              tableMenuOpen
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            <TableIcon className={cn("size-3.5", !tableMenuOpen && "text-primary")} />
            Tabel {tableMenuOpen ? "▲" : "▼"}
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setSymbolsOpen((s) => !s);
              setTableMenuOpen(false);
            }}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium cursor-pointer",
              symbolsOpen
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-accent",
            )}
          >
            Simbol {symbolsOpen ? "▲" : "▼"}
          </button>
        </div>

        {tableMenuOpen && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-xs">
            <span className="text-muted-foreground font-medium">Ukuran:</span>
            <div className="flex items-center gap-1">
              {[
                { rows: 2, cols: 2 },
                { rows: 3, cols: 3 },
                { rows: 3, cols: 4 },
                { rows: 4, cols: 4 },
              ].map((preset) => {
                const selected =
                  tableSize.rows === preset.rows && tableSize.cols === preset.cols;
                return (
                  <button
                    key={`${preset.rows}x${preset.cols}`}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setTableSize(preset)}
                    className={cn(
                      "rounded border px-2 py-1 font-medium cursor-pointer",
                      selected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-foreground hover:bg-accent",
                    )}
                  >
                    {preset.rows}×{preset.cols}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor
                    ?.chain()
                    .focus()
                    .insertTable({ rows: tableSize.rows, cols: tableSize.cols, withHeaderRow: false })
                    .run();
                  setTableMenuOpen(false);
                }}
                className="rounded-md border border-border bg-card px-2.5 py-1 font-medium text-foreground hover:bg-accent cursor-pointer"
              >
                Sisipkan Tanpa Header
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor
                    ?.chain()
                    .focus()
                    .insertTable({ rows: tableSize.rows, cols: tableSize.cols, withHeaderRow: true })
                    .run();
                  setTableMenuOpen(false);
                }}
                className="rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-medium text-primary hover:bg-primary/20 cursor-pointer"
              >
                Sisipkan dengan Header
              </button>
            </div>
          </div>
        )}

        {inTable && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-1.5 text-xs">
            <span className="text-muted-foreground font-medium mr-1">Tabel:</span>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor?.chain().focus().toggleHeaderRow().run()}
              className={cn(
                "rounded border px-2 py-1 font-medium cursor-pointer",
                activeTableHasHeader
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent",
              )}
              title="Aktifkan atau nonaktifkan baris paling atas sebagai header"
            >
              Baris Header
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor?.chain().focus().addRowAfter().run()}
              className="rounded border border-border bg-card px-2 py-1 hover:bg-accent cursor-pointer"
            >
              + Baris
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor?.chain().focus().deleteRow().run()}
              className="rounded border border-border bg-card px-2 py-1 hover:bg-accent cursor-pointer"
            >
              - Baris
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor?.chain().focus().addColumnAfter().run()}
              className="rounded border border-border bg-card px-2 py-1 hover:bg-accent cursor-pointer"
            >
              + Kolom
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor?.chain().focus().deleteColumn().run()}
              className="rounded border border-border bg-card px-2 py-1 hover:bg-accent cursor-pointer"
            >
              - Kolom
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor?.chain().focus().deleteTable().run()}
              className="rounded border border-border bg-card px-2 py-1 text-destructive hover:bg-accent cursor-pointer"
            >
              Hapus Tabel
            </button>
          </div>
        )}

        {symbolsOpen && (
          <div className="flex flex-wrap gap-1 border-t border-border pt-2">
            {QUICK_SYMBOLS.map((sym) => (
              <button
                key={sym}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().insertContent(sym).run()}
                className="inline-flex size-8 items-center justify-center rounded border border-border bg-background text-sm hover:bg-accent cursor-pointer"
              >
                {sym}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Word-Style Editing Canvas */}
      <div className={cn("word-editor-surface bg-card", minHeightClass)}>
        <EditorContent editor={editor} />
      </div>

      {/* 100% Visual Fraction / Power / Root Builder Modal */}
      <Dialog open={Boolean(mathModal)} onOpenChange={(open) => !open && setMathModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Sisipkan Penulisan Matematika</DialogTitle>
            <DialogDescription>
              Isi angkanya langsung pada kotak bentuk di bawah.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            {mathTab !== "raw" && (
              <div className="inline-flex w-full rounded-lg border border-border bg-muted/50 p-1">
                {(
                  [
                    { id: "fraction", label: "Pecahan" },
                    { id: "power", label: "Pangkat" },
                    { id: "root", label: "Akar" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMathTab(tab.id)}
                    className={cn(
                      "flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                      mathTab === tab.id
                        ? "bg-card text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {/* Visual Fraction Boxes */}
            {mathTab === "fraction" && (
              <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-muted/25 py-4 px-3">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[11px] text-muted-foreground">Depan (opsional)</span>
                  <Input
                    value={fracWhole}
                    onChange={(e) => setFracWhole(e.target.value)}
                    placeholder="2"
                    aria-label="Angka depan pecahan campuran"
                    className="w-16 text-center font-semibold"
                  />
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <Input
                    value={fracTop}
                    onChange={(e) => setFracTop(e.target.value)}
                    placeholder="Atas"
                    aria-label="Angka atas (pembilang)"
                    className="w-28 text-center font-semibold"
                  />
                  <div className="h-0.5 w-32 bg-foreground rounded-full" />
                  <Input
                    value={fracBottom}
                    onChange={(e) => setFracBottom(e.target.value)}
                    placeholder="Bawah"
                    aria-label="Angka bawah (penyebut)"
                    className="w-28 text-center font-semibold"
                  />
                </div>
              </div>
            )}

            {/* Visual Power Boxes */}
            {mathTab === "power" && (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-muted/25 py-5 px-3">
                <div className="flex flex-col items-center gap-1">
                  <Input
                    value={powBase}
                    onChange={(e) => setPowBase(e.target.value)}
                    placeholder="Bilangan"
                    aria-label="Bilangan dasar"
                    className="w-24 text-center text-base font-semibold"
                  />
                  <span className="text-[11px] text-muted-foreground">Bilangan</span>
                </div>
                <div className="flex flex-col items-center gap-1 -mt-7">
                  <Input
                    value={powExp}
                    onChange={(e) => setPowExp(e.target.value)}
                    placeholder="2"
                    aria-label="Angka pangkat"
                    className="w-16 h-9 text-center text-xs font-semibold"
                  />
                  <span className="text-[11px] text-muted-foreground">Pangkat</span>
                </div>
              </div>
            )}

            {/* Visual Root Boxes */}
            {mathTab === "root" && (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-muted/25 py-5 px-3">
                <div className="flex flex-col items-center gap-1 -mt-6">
                  <Input
                    value={rootDegree}
                    onChange={(e) => setRootDegree(e.target.value)}
                    placeholder="3"
                    aria-label="Pangkat akar (opsional)"
                    className="w-12 h-8 text-center text-xs"
                  />
                  <span className="text-[10px] text-muted-foreground">Akar ke-</span>
                </div>
                <span className="text-3xl font-light text-foreground select-none">√</span>
                <div className="flex flex-col items-center gap-1">
                  <Input
                    value={rootInner}
                    onChange={(e) => setRootInner(e.target.value)}
                    placeholder="144"
                    aria-label="Angka di dalam akar"
                    className="w-32 text-center font-semibold border-t-2 border-t-foreground"
                  />
                  <span className="text-[11px] text-muted-foreground">Angka di dalam akar</span>
                </div>
              </div>
            )}

            {/* Only shown if editing an imported custom expression from JSON/CSV */}
            {mathTab === "raw" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Ubah Teks Rumus
                </label>
                <Input
                  value={rawFallbackTex}
                  onChange={(e) => setRawFallbackTex(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            )}

            <div className="rounded-xl border border-border bg-muted/35 p-3 text-center">
              <p className="text-[11px] font-medium text-muted-foreground mb-1">Hasil Tampilan:</p>
              {computedTex ? (
                <div
                  className="text-lg py-1"
                  dangerouslySetInnerHTML={{ __html: renderSafeKatexHtml(computedTex, mathDisplay) }}
                />
              ) : (
                <p className="text-xs text-muted-foreground py-2">
                  Isi kotak angka di atas untuk melihat hasil tampilan.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {mathModal?.pos !== undefined ? (
                <Button type="button" variant="destructive" size="sm" onClick={handleDeleteMath}>
                  <Trash2 className="size-3.5" />
                  Hapus
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setMathModal(null)}>
                  Batal
                </Button>
                <Button type="button" onClick={handleSaveMath} disabled={!computedTex}>
                  {mathModal?.pos !== undefined ? "Simpan" : "Sisipkan"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Visual Step-by-Step Equation Builder Modal */}
      <Dialog open={Boolean(stepsModal)} onOpenChange={(open) => !open && setStepsModal(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Langkah Hitungan Berurut (=)</DialogTitle>
            <DialogDescription>
              Susun baris perhitungan satu per satu agar tanda sama dengan (=) otomatis sejajar rapi.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-1">
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {stepRows.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    value={row.lhs}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStepRows((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, lhs: val } : item)),
                      );
                    }}
                    placeholder="Kiri (misal: 2x)"
                    aria-label={`Baris ${idx + 1} kiri`}
                  />
                  <span className="font-bold text-muted-foreground">=</span>
                  <Input
                    value={row.rhs}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStepRows((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, rhs: val } : item)),
                      );
                    }}
                    placeholder="Kanan (misal: 6)"
                    aria-label={`Baris ${idx + 1} kanan`}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Hapus baris"
                    onClick={() =>
                      setStepRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev))
                    }
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStepRows((prev) => [...prev, { lhs: "", rhs: "" }])}
            >
              <Plus className="size-3.5" />
              Tambah Baris
            </Button>

            <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
              {stepsModal?.pos !== undefined ? (
                <Button type="button" variant="destructive" size="sm" onClick={handleDeleteSteps}>
                  <Trash2 className="size-3.5" />
                  Hapus Blok
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setStepsModal(null)}>
                  Batal
                </Button>
                <Button
                  type="button"
                  onClick={handleSaveSteps}
                  disabled={stepRows.every((r) => !r.lhs.trim() && !r.rhs.trim())}
                >
                  {stepsModal?.pos !== undefined ? "Simpan Langkah" : "Sisipkan Langkah"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
