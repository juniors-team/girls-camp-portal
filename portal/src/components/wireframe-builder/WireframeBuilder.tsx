"use client";

/**
 * WireframeBuilder — drag-and-drop layout builder for Day 3.
 *
 * Palette (left): components grouped as Basics + Product/Service/App/Community,
 *   each with a core set + a "More" expander. Drag a card onto the canvas, or tap
 *   to append. Every component renders as a grey wireframe skeleton.
 *
 * Canvas (right): a dotted scratch pad. Components flow top→bottom:
 *   • "full" components take the whole width and stack.
 *   • "small" components take only their space; consecutive smalls share a ROW and
 *     sit left / center / right (set with the ◧ ◯ ◨ toggle) — e.g. logo left,
 *     notification bell right. Desktop / Phone frame toggle.
 *
 * Reorder via the drag handle (mouse, touch, keyboard). Changes call onChange;
 * the Day 3 flow debounces the server save.
 */

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  closestCenter,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import {
  groupedPalette,
  makeBlock,
  makePage,
  paletteItemFor,
  sizeOf,
  toRows,
  MAX_PAGES,
  PAGE_NAME_MAX,
  type BlockAlign,
  type BrandKind,
  type PaletteItem,
  type WireframeBlock,
  type WireframeBlockType,
  type WireframePage,
} from "@/lib/day-3-types";
import "./WireframeBuilder.css";

type Props = {
  pages: WireframePage[];
  brandKind: BrandKind | null;
  brandColor?: string;
  disabled?: boolean;
  onChange: (next: WireframePage[]) => void;
};

type Frame = "web" | "phone";
const CANVAS_ID = "wfb-canvas-zone";

type ActiveDrag =
  | { kind: "palette"; type: WireframeBlockType }
  | { kind: "stack"; id: string }
  | null;

export function WireframeBuilder({ pages, brandKind, brandColor, disabled, onChange }: Props) {
  const groups = groupedPalette(brandKind);
  const [frame, setFrame] = useState<Frame>("web");
  const [active, setActive] = useState<ActiveDrag>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [activePageId, setActivePageId] = useState<string>(pages[0]?.id ?? "");
  const [renamingId, setRenamingId] = useState<string | null>(null);

  // Resolve the active page, clamping to a valid one if the id went stale
  // (e.g. after a delete or an external re-seed). This is the source of truth.
  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0] ?? null;
  const blocks = activePage?.blocks ?? [];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const draggingPalette = active?.kind === "palette";

  // ── Page-scoped writes: replace the active page's blocks, keep the rest ──
  function setActiveBlocks(next: WireframeBlock[]) {
    if (!activePage) return;
    onChange(pages.map((p) => (p.id === activePage.id ? { ...p, blocks: next } : p)));
  }

  // ── Page CRUD ──
  function addPage() {
    if (disabled || pages.length >= MAX_PAGES) return;
    const page = makePage(`Page ${pages.length + 1}`, []);
    onChange([...pages, page]);
    setActivePageId(page.id);
    setRenamingId(page.id);
  }
  function deletePage(id: string) {
    if (disabled || pages.length <= 1) return;
    const idx = pages.findIndex((p) => p.id === id);
    const next = pages.filter((p) => p.id !== id);
    onChange(next);
    const fallback = next[Math.max(0, idx - 1)];
    if (fallback) setActivePageId(fallback.id);
  }
  function renamePage(id: string, name: string) {
    onChange(pages.map((p) => (p.id === id ? { ...p, name: name.slice(0, PAGE_NAME_MAX) } : p)));
  }
  function movePage(id: string, dir: -1 | 1) {
    const idx = pages.findIndex((p) => p.id === id);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= pages.length) return;
    onChange(arrayMove(pages, idx, j));
  }

  function handleDragStart(e: DragStartEvent) {
    const data = e.active.data.current as { kind?: string; type?: string } | undefined;
    if (data?.kind === "palette" && data.type) setActive({ kind: "palette", type: data.type });
    else setActive({ kind: "stack", id: String(e.active.id) });
  }
  function handleDragOver(e: DragOverEvent) {
    setOverId(e.over ? String(e.over.id) : null);
  }
  function handleDragEnd(e: DragEndEvent) {
    const { active: a, over } = e;
    const data = a.data.current as { kind?: string; type?: string } | undefined;
    if (data?.kind === "palette" && data.type) {
      if (!disabled && activePage) {
        const oid = over ? String(over.id) : null;
        let index = blocks.length;
        if (oid && oid !== CANVAS_ID) {
          const i = blocks.findIndex((b) => b.id === oid);
          if (i >= 0) index = i;
        }
        const next = [...blocks];
        next.splice(index, 0, makeBlock(data.type));
        setActiveBlocks(next);
      }
    } else if (over && a.id !== over.id && over.id !== CANVAS_ID) {
      const oldIndex = blocks.findIndex((b) => b.id === a.id);
      const newIndex = blocks.findIndex((b) => b.id === over.id);
      if (oldIndex >= 0 && newIndex >= 0) setActiveBlocks(arrayMove(blocks, oldIndex, newIndex));
    }
    setActive(null);
    setOverId(null);
  }
  function handleDragCancel() {
    setActive(null);
    setOverId(null);
  }

  function addBlock(type: WireframeBlockType) {
    if (disabled || !activePage) return;
    setActiveBlocks([...blocks, makeBlock(type)]);
  }
  function removeBlock(id: string) {
    if (disabled) return;
    setActiveBlocks(blocks.filter((b) => b.id !== id));
  }
  function renameBlock(id: string, title: string) {
    setActiveBlocks(blocks.map((b) => (b.id === id ? { ...b, props: { ...b.props, title } } : b)));
  }
  function alignBlock(id: string, align: BlockAlign) {
    setActiveBlocks(blocks.map((b) => (b.id === id ? { ...b, align } : b)));
  }

  const rows = toRows(blocks);
  const activeBlock =
    active?.kind === "stack" ? blocks.find((b) => b.id === active.id) ?? null : null;

  return (
    <DndContext
      id="wfb-dnd"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="wfb-shell">
        {/* ── Palette ── */}
        <div className="wfb-palette">
          <p className="wfb-palette-label">Drag or tap to add ↓</p>
          {groups.map((g) => (
            <PaletteGroupBlock
              key={g.group}
              group={g}
              brandColor={brandColor}
              disabled={disabled}
              onAdd={addBlock}
            />
          ))}
        </div>

        {/* ── Canvas ── */}
        <div className="wfb-canvas-col">
          {/* Page tabs — switch, add, rename, reorder, delete */}
          <div className="wfb-pagebar" role="tablist" aria-label="Pages">
            {pages.map((p, i) => {
              const isActive = activePage?.id === p.id;
              const isRenaming = renamingId === p.id;
              return (
                <div key={p.id} className={`wfb-page-tab${isActive ? " is-active" : ""}`}>
                  {isRenaming ? (
                    <input
                      className="wfb-page-rename"
                      value={p.name}
                      maxLength={PAGE_NAME_MAX}
                      autoFocus
                      onChange={(e) => renamePage(p.id, e.target.value)}
                      onBlur={() => setRenamingId(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); setRenamingId(null); }
                      }}
                      disabled={disabled}
                    />
                  ) : (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className="wfb-page-btn"
                      onClick={() => setActivePageId(p.id)}
                      onDoubleClick={() => { if (!disabled) setRenamingId(p.id); }}
                      title={disabled ? p.name : "Click to open · double-click to rename"}
                    >
                      <span className="wfb-page-name">{p.name.trim() || `Page ${i + 1}`}</span>
                      <span className="wfb-page-count">{p.blocks.length}</span>
                    </button>
                  )}
                  {isActive && !disabled && !isRenaming && (
                    <span className="wfb-page-tools">
                      <button type="button" className="wfb-page-tool" onClick={() => movePage(p.id, -1)} disabled={i === 0} aria-label="Move page left">‹</button>
                      <button type="button" className="wfb-page-tool" onClick={() => setRenamingId(p.id)} aria-label="Rename page">✎</button>
                      <button type="button" className="wfb-page-tool" onClick={() => movePage(p.id, 1)} disabled={i === pages.length - 1} aria-label="Move page right">›</button>
                      {pages.length > 1 && (
                        <button
                          type="button"
                          className="wfb-page-tool is-danger"
                          onClick={() => { if (window.confirm(`Delete the "${p.name.trim() || "Untitled"}" page?`)) deletePage(p.id); }}
                          aria-label="Delete page"
                        >✕</button>
                      )}
                    </span>
                  )}
                </div>
              );
            })}
            {!disabled && pages.length < MAX_PAGES && (
              <button type="button" className="wfb-page-add" onClick={addPage}>+ New page</button>
            )}
          </div>

          <div className="wfb-toolbar">
            <p className="wfb-canvas-label">
              {activePage ? <><b>{activePage.name.trim() || "Untitled"}</b> — drag pieces in</> : "Your page — drag pieces in"}
            </p>
            <div className="wfb-frame-toggle" role="group" aria-label="Preview frame">
              <button type="button" className={`wfb-frame-btn${frame === "web" ? " is-on" : ""}`} onClick={() => setFrame("web")} aria-pressed={frame === "web"}>🖥 Desktop</button>
              <button type="button" className={`wfb-frame-btn${frame === "phone" ? " is-on" : ""}`} onClick={() => setFrame("phone")} aria-pressed={frame === "phone"}>📱 Phone</button>
            </div>
          </div>

          <div className={`wfb-frame is-${frame}`}>
            <CanvasDropZone active={draggingPalette}>
              {blocks.length === 0 ? (
                <div className={`wfb-empty${draggingPalette ? " is-dropping" : ""}`}>
                  <span className="wfb-empty-icon" aria-hidden><span /><span /><span /></span>
                  <p className="wfb-empty-title">{draggingPalette ? "Drop it here ↓" : "Build your page here"}</p>
                  <p className="wfb-empty-sub">Drag a piece from the palette, or tap one. Full sections stack; small pieces share a row.</p>
                </div>
              ) : (
                <SortableContext items={blocks.map((b) => b.id)} strategy={rectSortingStrategy}>
                  <div className="wfb-stack">
                    {rows.map((row, ri) =>
                      row.kind === "full" ? (
                        <PlacedItem
                          key={row.block.id}
                          block={row.block}
                          brandColor={brandColor}
                          disabled={disabled}
                          dropBefore={draggingPalette && overId === row.block.id}
                          onRemove={() => removeBlock(row.block.id)}
                          onRename={(t) => renameBlock(row.block.id, t)}
                          onAlign={(al) => alignBlock(row.block.id, al)}
                        />
                      ) : (
                        <div className="wfb-smallrow" key={`r${ri}`}>
                          {(["left", "center", "right"] as const).map((al) => (
                            <div className={`wfb-bucket al-${al}`} key={al}>
                              {row.blocks
                                .filter((b) => (b.align ?? "center") === al)
                                .map((b) => (
                                  <PlacedItem
                                    key={b.id}
                                    block={b}
                                    brandColor={brandColor}
                                    disabled={disabled}
                                    dropBefore={draggingPalette && overId === b.id}
                                    onRemove={() => removeBlock(b.id)}
                                    onRename={(t) => renameBlock(b.id, t)}
                                    onAlign={(a2) => alignBlock(b.id, a2)}
                                  />
                                ))}
                            </div>
                          ))}
                        </div>
                      )
                    )}
                  </div>
                </SortableContext>
              )}
            </CanvasDropZone>
          </div>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {active?.kind === "palette" ? (
          <div className="wfb-drag-ghost">
            <span className="wfb-ghost-label">{paletteItemFor(active.type)?.label ?? active.type}</span>
            <Skeleton type={active.type} brandColor={brandColor} mini />
          </div>
        ) : activeBlock ? (
          <div className="wfb-drag-ghost">
            <span className="wfb-ghost-label">{paletteItemFor(activeBlock.type)?.label ?? activeBlock.type}</span>
            <Skeleton type={activeBlock.type} brandColor={brandColor} mini />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// ──────────────────────────────────────────────────────────────────

function CanvasDropZone({ active, children }: { active: boolean; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_ID });
  return (
    <div ref={setNodeRef} className={`wfb-canvas${active ? " is-dropping" : ""}${active && isOver ? " is-over" : ""}`}>
      {children}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────

function PaletteGroupBlock({
  group, brandColor, disabled, onAdd,
}: {
  group: ReturnType<typeof groupedPalette>[number];
  brandColor?: string;
  disabled?: boolean;
  onAdd: (t: WireframeBlockType) => void;
}) {
  const [showMore, setShowMore] = useState(false);
  return (
    <div className="wfb-group">
      <p className="wfb-group-label">{group.label}</p>
      <div className="wfb-group-items">
        {group.core.map((p) => (
          <PaletteCard key={p.type} item={p} brandColor={brandColor} disabled={disabled} onAdd={() => onAdd(p.type)} />
        ))}
        {showMore && group.more.map((p) => (
          <PaletteCard key={p.type} item={p} brandColor={brandColor} disabled={disabled} onAdd={() => onAdd(p.type)} />
        ))}
      </div>
      {group.more.length > 0 && (
        <button type="button" className="wfb-more" onClick={() => setShowMore((s) => !s)}>
          {showMore ? "Less −" : `More + (${group.more.length})`}
        </button>
      )}
    </div>
  );
}

function PaletteCard({
  item, brandColor, disabled, onAdd,
}: {
  item: PaletteItem; brandColor?: string; disabled?: boolean; onAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${item.type}`,
    data: { kind: "palette", type: item.type },
    disabled,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`wfb-palette-item size-${item.size}${isDragging ? " is-dragging" : ""}`}
      onClick={onAdd}
      disabled={disabled}
      title={item.helper}
      {...attributes}
      {...listeners}
    >
      <span className="wfb-palette-head">
        <span className="wfb-palette-name">{item.label}</span>
        <span className={`wfb-palette-tag t-${item.size}`}>{item.size === "full" ? "Full" : "Small"}</span>
      </span>
      <span className="wfb-palette-preview" aria-hidden><Skeleton type={item.type} brandColor={brandColor} mini /></span>
    </button>
  );
}

// ──────────────────────────────────────────────────────────────────

type PlacedProps = {
  block: WireframeBlock;
  brandColor?: string;
  disabled?: boolean;
  dropBefore?: boolean;
  onRemove: () => void;
  onRename: (title: string) => void;
  onAlign: (align: BlockAlign) => void;
};

function PlacedItem({ block, brandColor, disabled, dropBefore, onRemove, onRename, onAlign }: PlacedProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({ id: block.id, disabled });
  const def = paletteItemFor(block.type);
  const isSmall = sizeOf(block.type) === "small";
  const [editing, setEditing] = useState(false);

  // No live sort transform — the custom full/small bucket layout doesn't map to
  // a sortable strategy, so we keep items put and reorder on drop. While
  // dragging, the source is hidden and the compact ghost follows the cursor.
  const style: React.CSSProperties = {
    opacity: isDragging ? 0 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className={`wfb-item-wrap size-${isSmall ? "small" : "full"}`}>
      {dropBefore && <span className="wfb-drop-line" aria-hidden />}
      <div className="wfb-item">
        <div className="wfb-item-head">
          <button type="button" className="wfb-item-handle" aria-label="Drag to reorder" disabled={disabled} {...attributes} {...listeners}>⋮⋮</button>
          <div className="wfb-item-body">
            <p className="wfb-item-type">{def?.label ?? block.type}</p>
            {!isSmall && (
              editing ? (
                <input
                  type="text" className="wfb-item-title-input" value={block.props.title ?? ""}
                  onChange={(e) => onRename(e.target.value)} onBlur={() => setEditing(false)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setEditing(false); } }}
                  placeholder="Section title…" maxLength={60} autoFocus disabled={disabled}
                />
              ) : (
                <button type="button" className="wfb-item-title" onClick={() => !disabled && setEditing(true)} disabled={disabled}>
                  {block.props.title?.trim() || <span className="wfb-item-title-empty">{def?.defaultTitle ? `“${def.defaultTitle}”` : "tap to title"}</span>}
                </button>
              )
            )}
          </div>
          <button type="button" className="wfb-item-remove" onClick={onRemove} aria-label="Remove" disabled={disabled}>✕</button>
        </div>
        <div className="wfb-item-preview" aria-hidden><Skeleton type={block.type} brandColor={brandColor} /></div>
        {isSmall && !disabled && (
          <div className="wfb-align" role="group" aria-label="Position">
            {(["left", "center", "right"] as const).map((al) => (
              <button
                key={al} type="button"
                className={`wfb-align-btn${(block.align ?? "center") === al ? " is-on" : ""}`}
                onClick={() => onAlign(al)}
                aria-label={al} aria-pressed={(block.align ?? "center") === al}
              >{al === "left" ? "◧" : al === "center" ? "▣" : "◨"}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// Skeleton — a tiny grey wireframe per archetype.
// ──────────────────────────────────────────────────────────────────

const GREY = "rgba(74, 52, 46, 0.14)";
const GREY_DARK = "rgba(74, 52, 46, 0.26)";

function Skeleton({ type, brandColor, mini }: { type: WireframeBlockType; brandColor?: string; mini?: boolean }) {
  const def = paletteItemFor(type);
  const arch = def?.archetype ?? "text";
  const accent = brandColor && /^#([0-9a-fA-F]{6})$/.test(brandColor) ? brandColor : "#E54A62";
  const tint = accent + "26";
  const f = mini ? 0.74 : 1;
  const h = (px: number) => Math.max(3, Math.round(px * f));
  const line = (w: string, height = 6, dark = false): React.CSSProperties => ({ display: "block", width: w, height: h(height), borderRadius: 3, background: dark ? GREY_DARK : GREY });
  const col = (gap: number): React.CSSProperties => ({ display: "flex", flexDirection: "column", gap });
  const box = (height: number, bg = GREY): React.CSSProperties => ({ height: h(height), borderRadius: 5, background: bg });

  switch (arch) {
    case "hero":
      return (
        <div className="wfb-sk" style={{ background: tint, borderRadius: 8, padding: `${h(12)}px ${h(14)}px`, ...col(h(7)), alignItems: "flex-start" }}>
          <span style={line("64%", 10, true)} /><span style={line("42%", 6)} />
          <span style={{ marginTop: h(2), width: h(66), height: h(15), borderRadius: 8, background: accent }} />
        </div>
      );
    case "text":
      return <div className="wfb-sk" style={col(h(6))}><span style={line("52%", 8, true)} /><span style={line("100%")} /><span style={line("100%")} /><span style={line("72%")} /></div>;
    case "image":
      return (
        <div className="wfb-sk" style={{ height: h(56), background: GREY, borderRadius: 6, position: "relative", overflow: "hidden" }}>
          <span style={{ position: "absolute", top: h(8), right: h(10), width: h(12), height: h(12), borderRadius: "50%", background: tint }} />
          <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 0, borderBottom: `${h(24)}px solid rgba(74,52,46,0.2)`, borderLeft: `${h(32)}px solid transparent`, borderRight: `${h(18)}px solid transparent` }} />
        </div>
      );
    case "button":
      return <div className="wfb-sk" style={{ display: "flex", justifyContent: "center", padding: `${h(6)}px 0` }}><span style={{ width: h(116), height: h(19), borderRadius: 10, background: accent }} /></div>;
    case "chip":
      return <span style={{ display: "inline-block", width: h(74), height: h(18), borderRadius: 9, background: accent }} />;
    case "quote":
      return (
        <div className="wfb-sk" style={{ ...col(h(6)), alignItems: "center" }}>
          <span style={{ display: "flex", gap: h(4) }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: h(8), height: h(8), borderRadius: "50%", background: tint }} />)}</span>
          <span style={line("82%")} /><span style={line("58%")} />
        </div>
      );
    case "contact":
      return <div className="wfb-sk" style={col(h(7))}><span style={line("46%", 8, true)} /><span style={{ ...box(30), border: `1.5px solid ${GREY}`, background: "transparent" }} /></div>;
    case "footer":
      return <div className="wfb-sk" style={{ ...box(20), display: "flex", alignItems: "center", justifyContent: "center", gap: h(8) }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: h(20), height: h(5), borderRadius: 3, background: GREY_DARK }} />)}</div>;
    case "grid":
      return <div className="wfb-sk" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: h(6) }}>{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} style={box(22)} />)}</div>;
    case "feature":
      return (
        <div className="wfb-sk" style={{ display: "flex", gap: h(9) }}>
          <span style={{ width: "40%", ...box(52) }} />
          <div style={{ ...col(h(6)), flex: 1, justifyContent: "center" }}><span style={line("70%", 8, true)} /><span style={line("100%")} /><span style={line("84%")} /><span style={{ marginTop: h(2), width: h(56), height: h(14), borderRadius: 7, background: accent }} /></div>
        </div>
      );
    case "list":
      return (
        <div className="wfb-sk" style={col(h(7))}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ display: "flex", gap: h(8), alignItems: "center" }}>
              <span style={{ width: h(22), height: h(22), borderRadius: 5, background: tint, flexShrink: 0 }} />
              <span style={{ ...col(h(4)), flex: 1 }}><span style={line("58%")} /><span style={line("88%")} /></span>
            </span>
          ))}
        </div>
      );
    case "badges":
      return <div className="wfb-sk" style={{ display: "flex", gap: h(6), flexWrap: "wrap" }}>{[60, 48, 54].map((w, i) => <span key={i} style={{ width: h(w), height: h(15), borderRadius: 100, background: tint }} />)}</div>;
    case "pricing":
      return <div className="wfb-sk" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: h(6) }}>{[0, 1, 2].map((i) => <span key={i} style={{ ...box(48), border: i === 1 ? `1.5px solid ${accent}` : "none" }} />)}</div>;
    case "mockup":
      return <div className="wfb-sk" style={{ display: "flex", justifyContent: "center" }}><span style={{ width: h(46), height: h(64), borderRadius: 8, border: `2px solid ${GREY_DARK}`, padding: h(5), display: "flex", flexDirection: "column", gap: h(4) }}><span style={line("100%", 5)} /><span style={line("80%", 5)} /><span style={{ ...box(20), marginTop: "auto" }} /></span></div>;
    case "logo":
      return <span style={{ display: "inline-flex", gap: h(6), alignItems: "center" }}><span style={{ width: h(16), height: h(16), borderRadius: "50%", background: tint }} /><span style={line(`${h(34)}px`, 6)} /></span>;
    case "bell":
      return <span style={{ position: "relative", display: "inline-block", width: h(20), height: h(20) }}><span style={{ width: h(20), height: h(20), borderRadius: "50%", background: GREY, display: "block" }} /><span style={{ position: "absolute", top: -2, right: -2, width: h(8), height: h(8), borderRadius: "50%", background: accent }} /></span>;
    case "avatar":
      return <span style={{ display: "inline-block", width: h(22), height: h(22), borderRadius: "50%", background: GREY }} />;
    case "nav":
      return <span style={{ display: "inline-flex", gap: h(6), alignItems: "center" }}>{[18, 16, 18].map((w, i) => <span key={i} style={{ width: h(w), height: h(6), borderRadius: 3, background: GREY }} />)}</span>;
    case "search":
      return <span style={{ display: "inline-flex", alignItems: "center", gap: h(5), width: h(120), maxWidth: "100%", height: h(18), borderRadius: 100, border: `1.5px solid ${GREY}`, padding: `0 ${h(8)}px` }}><span style={{ width: h(7), height: h(7), borderRadius: "50%", background: GREY_DARK }} /><span style={line("60%", 4)} /></span>;
    case "calendar":
      return <div className="wfb-sk" style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: h(3) }}>{Array.from({ length: 21 }).map((_, i) => <span key={i} style={{ aspectRatio: "1", borderRadius: 2, background: i === 9 ? accent : GREY }} />)}</div>;
    case "downloads":
      return <span style={{ display: "inline-flex", gap: h(6) }}>{[0, 1].map((i) => <span key={i} style={{ width: h(56), height: h(18), borderRadius: 5, background: GREY_DARK }} />)}</span>;
    case "chatlink":
      return <span style={{ display: "inline-flex", alignItems: "center", gap: h(6), height: h(18), borderRadius: 100, background: accent, padding: `0 ${h(10)}px` }}><span style={{ width: h(8), height: h(8), borderRadius: "50%", background: "rgba(255,255,255,0.9)" }} /><span style={{ width: h(34), height: h(5), borderRadius: 3, background: "rgba(255,255,255,0.85)" }} /></span>;
    case "tiles":
      return <div className="wfb-sk" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: h(5) }}>{[0, 1, 2, 3].map((i) => <span key={i} style={{ ...col(h(3)), alignItems: "center" }}><span style={{ width: "100%", ...box(20) }} /><span style={line("70%", 4)} /></span>)}</div>;
    case "card":
      return <span style={{ display: "inline-block", width: h(86), ...col(h(4)), padding: h(5), border: `1px solid ${GREY}`, borderRadius: 6 }}><span style={box(26)} /><span style={line("80%", 5)} /><span style={{ width: h(28), height: h(10), borderRadius: 5, background: accent }} /></span>;
    case "stat":
      return <span style={{ display: "inline-flex", alignItems: "center", gap: h(5), height: h(16) }}><span style={{ width: h(34), height: h(8), borderRadius: 3, background: accent }} /><span style={line(`${h(28)}px`, 6)} /></span>;
    default:
      return <div className="wfb-sk" style={col(h(6))}><span style={line("60%", 8, true)} /><span style={line("100%")} /></div>;
  }
}
