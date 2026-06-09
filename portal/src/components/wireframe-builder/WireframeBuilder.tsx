"use client";

/**
 * WireframeBuilder — drag-and-drop wireframe builder for Day 3.
 *
 * Concept (inspired by a layout-builder reference): the girl assembles her
 * page on a dotted-grid "scratch pad" canvas. Every section — both the ones
 * placed on the canvas and the ones in the palette — renders as a little
 * GREY WIREFRAME SKELETON of what that section looks like, so the canvas
 * reads as an actual rough draft of her site instead of a list of labels.
 *
 * Left:  palette of section types (mini skeleton preview + label + helper).
 *        DRAG a card onto the canvas to drop it where you want — or just
 *        TAP it to append (kept as a touch-friendly fallback).
 * Right: the canvas (dotted grid) holding her sortable stack of sections.
 *        Drag the handle to reorder (mouse, touch + keyboard, via @dnd-kit).
 *        Tap the title to rename. ✕ to remove.
 *        A Desktop / Phone toggle frames the canvas like a real screen.
 *
 * One <DndContext> wraps BOTH the palette and the canvas:
 *   • palette cards   → useDraggable (id "palette-<type>")  → drop = insert
 *   • placed sections → useSortable  (id <block.id>)        → drag = reorder
 *
 * Stack changes call onChange — the Day 3 view debounces server saves on top.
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
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  availablePalette,
  makeBlock,
  paletteItemFor,
  type BrandKind,
  type PaletteItem,
  type WireframeBlock,
  type WireframeBlockType,
} from "@/lib/day-3-types";
import "./WireframeBuilder.css";

type Props = {
  blocks: WireframeBlock[];
  brandKind: BrandKind | null;
  /** Her Day 2 main brand color — tints hero bands + buttons in the previews. */
  brandColor?: string;
  disabled?: boolean;
  onChange: (next: WireframeBlock[]) => void;
};

type Frame = "web" | "phone";

const CANVAS_ID = "wfb-canvas-zone";

/** What's currently being dragged (drives the floating ghost + drop line). */
type ActiveDrag =
  | { kind: "palette"; type: WireframeBlockType }
  | { kind: "stack"; id: string }
  | null;

export function WireframeBuilder({
  blocks,
  brandKind,
  brandColor,
  disabled,
  onChange,
}: Props) {
  const palette = availablePalette(brandKind);
  const [frame, setFrame] = useState<Frame>("web");
  const [active, setActive] = useState<ActiveDrag>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    // Press-and-hold to drag on touch, so the palette can still scroll.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 160, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const draggingPalette = active?.kind === "palette";

  function handleDragStart(e: DragStartEvent) {
    const data = e.active.data.current as
      | { kind?: string; type?: WireframeBlockType }
      | undefined;
    if (data?.kind === "palette" && data.type) {
      setActive({ kind: "palette", type: data.type });
    } else {
      setActive({ kind: "stack", id: String(e.active.id) });
    }
  }

  function handleDragOver(e: DragOverEvent) {
    setOverId(e.over ? String(e.over.id) : null);
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active: a, over } = e;
    const data = a.data.current as
      | { kind?: string; type?: WireframeBlockType }
      | undefined;

    if (data?.kind === "palette" && data.type) {
      // New section dragged from the palette → insert it.
      if (!disabled) {
        const oid = over ? String(over.id) : null;
        let index = blocks.length; // default: append
        if (oid && oid !== CANVAS_ID) {
          const i = blocks.findIndex((b) => b.id === oid);
          if (i >= 0) index = i; // drop = insert BEFORE the hovered section
        }
        const next = [...blocks];
        next.splice(index, 0, makeBlock(data.type));
        onChange(next);
      }
    } else if (over && a.id !== over.id && over.id !== CANVAS_ID) {
      // Existing section dragged → reorder.
      const oldIndex = blocks.findIndex((b) => b.id === a.id);
      const newIndex = blocks.findIndex((b) => b.id === over.id);
      if (oldIndex >= 0 && newIndex >= 0) {
        onChange(arrayMove(blocks, oldIndex, newIndex));
      }
    }
    setActive(null);
    setOverId(null);
  }

  function handleDragCancel() {
    setActive(null);
    setOverId(null);
  }

  function addBlock(type: WireframeBlockType) {
    if (disabled) return;
    onChange([...blocks, makeBlock(type)]);
  }

  function removeBlock(id: string) {
    if (disabled) return;
    onChange(blocks.filter((b) => b.id !== id));
  }

  function renameBlock(id: string, title: string) {
    onChange(
      blocks.map((b) => (b.id === id ? { ...b, props: { ...b.props, title } } : b))
    );
  }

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
        {/* ── Palette (left) ── */}
        <div className="wfb-palette">
          <p className="wfb-palette-label">Sections — drag or tap to add ↓</p>
          <ul className="wfb-palette-list">
            {palette.map((p) => (
              <PaletteCard
                key={p.type}
                item={p}
                brandColor={brandColor}
                disabled={disabled}
                onAdd={() => addBlock(p.type)}
              />
            ))}
          </ul>
        </div>

        {/* ── Canvas (right) ── */}
        <div className="wfb-canvas-col">
          <div className="wfb-toolbar">
            <p className="wfb-canvas-label">Your page — top to bottom</p>
            <div className="wfb-frame-toggle" role="group" aria-label="Preview frame">
              <button
                type="button"
                className={`wfb-frame-btn${frame === "web" ? " is-on" : ""}`}
                onClick={() => setFrame("web")}
                aria-pressed={frame === "web"}
              >
                🖥 Desktop
              </button>
              <button
                type="button"
                className={`wfb-frame-btn${frame === "phone" ? " is-on" : ""}`}
                onClick={() => setFrame("phone")}
                aria-pressed={frame === "phone"}
              >
                📱 Phone
              </button>
            </div>
          </div>

          <div className={`wfb-frame is-${frame}`}>
            <CanvasDropZone active={draggingPalette}>
              {blocks.length === 0 ? (
                <div className={`wfb-empty${draggingPalette ? " is-dropping" : ""}`}>
                  <span className="wfb-empty-icon" aria-hidden>
                    <span />
                    <span />
                    <span />
                  </span>
                  <p className="wfb-empty-title">
                    {draggingPalette ? "Drop it here ↓" : "Build your page here"}
                  </p>
                  <p className="wfb-empty-sub">
                    Drag a section from the palette, or tap one. They stack
                    here — drag the handle to reorder.
                  </p>
                </div>
              ) : (
                <SortableContext
                  items={blocks.map((b) => b.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <ul className="wfb-stack">
                    {blocks.map((b, i) => (
                      <StackItem
                        key={b.id}
                        block={b}
                        index={i}
                        brandColor={brandColor}
                        disabled={disabled}
                        dropBefore={draggingPalette && overId === b.id}
                        onRemove={() => removeBlock(b.id)}
                        onRename={(t) => renameBlock(b.id, t)}
                      />
                    ))}
                    {/* Append indicator when hovering below the last section */}
                    {draggingPalette && overId === CANVAS_ID && (
                      <li className="wfb-drop-line is-end" aria-hidden />
                    )}
                  </ul>
                </SortableContext>
              )}
            </CanvasDropZone>
          </div>
        </div>
      </div>

      {/* Floating ghost that follows the cursor while dragging from palette */}
      <DragOverlay dropAnimation={null}>
        {active?.kind === "palette" ? (
          <div className="wfb-drag-ghost">
            <SectionSkeleton type={active.type} color={brandColor} mini />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// ──────────────────────────────────────────────────────────────────

/** The dotted canvas, registered as a droppable so palette cards can land. */
function CanvasDropZone({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_ID });
  return (
    <div
      ref={setNodeRef}
      className={`wfb-canvas${active ? " is-dropping" : ""}${
        active && isOver ? " is-over" : ""
      }`}
    >
      {children}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────

function PaletteCard({
  item,
  brandColor,
  disabled,
  onAdd,
}: {
  item: PaletteItem;
  brandColor?: string;
  disabled?: boolean;
  onAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${item.type}`,
    data: { kind: "palette", type: item.type },
    disabled,
  });

  return (
    <li>
      <button
        ref={setNodeRef}
        type="button"
        className={`wfb-palette-item${item.brandKind ? " is-kind" : ""}${
          isDragging ? " is-dragging" : ""
        }`}
        onClick={onAdd}
        disabled={disabled}
        title={item.helper}
        {...attributes}
        {...listeners}
      >
        <span className="wfb-palette-head">
          <span className="wfb-palette-name">{item.label}</span>
          {item.brandKind && (
            <span className="wfb-palette-tag">{capitalize(item.brandKind)}</span>
          )}
        </span>
        <span className="wfb-palette-preview" aria-hidden>
          <SectionSkeleton type={item.type} color={brandColor} mini />
        </span>
        <span className="wfb-palette-helper">{item.helper}</span>
      </button>
    </li>
  );
}

// ──────────────────────────────────────────────────────────────────

type StackItemProps = {
  block: WireframeBlock;
  index: number;
  brandColor?: string;
  disabled?: boolean;
  /** Show an insertion line above this section (a palette drag is hovering it). */
  dropBefore?: boolean;
  onRemove: () => void;
  onRename: (title: string) => void;
};

function StackItem({
  block,
  index,
  brandColor,
  disabled,
  dropBefore,
  onRemove,
  onRename,
}: StackItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: block.id, disabled });
  const def = paletteItemFor(block.type);
  const [editing, setEditing] = useState(false);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 5 : undefined,
  };

  return (
    <li ref={setNodeRef} style={style} className="wfb-item-wrap">
      {dropBefore && <span className="wfb-drop-line" aria-hidden />}
      <div className="wfb-item">
        <div className="wfb-item-head">
          <span className="wfb-item-index">{index + 1}</span>
          <button
            type="button"
            className="wfb-item-handle"
            aria-label="Drag to reorder"
            disabled={disabled}
            {...attributes}
            {...listeners}
          >
            ⋮⋮
          </button>
          <div className="wfb-item-body">
            <p className="wfb-item-type">{def?.label ?? block.type}</p>
            {editing ? (
              <input
                type="text"
                className="wfb-item-title-input"
                value={block.props.title ?? ""}
                onChange={(e) => onRename(e.target.value)}
                onBlur={() => setEditing(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setEditing(false);
                  }
                }}
                placeholder="Section title…"
                maxLength={60}
                autoFocus
                disabled={disabled}
              />
            ) : (
              <button
                type="button"
                className="wfb-item-title"
                onClick={() => !disabled && setEditing(true)}
                disabled={disabled}
              >
                {block.props.title?.trim() || (
                  <span className="wfb-item-title-empty">
                    {def?.defaultTitle ? `“${def.defaultTitle}”` : "tap to title"}
                  </span>
                )}
              </button>
            )}
          </div>
          <button
            type="button"
            className="wfb-item-remove"
            onClick={onRemove}
            aria-label="Remove section"
            disabled={disabled}
          >
            ✕
          </button>
        </div>
        <div className="wfb-item-preview" aria-hidden>
          <SectionSkeleton type={block.type} color={brandColor} />
        </div>
      </div>
    </li>
  );
}

// ──────────────────────────────────────────────────────────────────
// SectionSkeleton — a tiny grey wireframe of each section type.
// Used in the palette (mini), on the canvas, and in the drag ghost.
// ──────────────────────────────────────────────────────────────────

type Arch =
  | "hero"
  | "text"
  | "image"
  | "button"
  | "quote"
  | "contact"
  | "footer"
  | "grid"
  | "feature"
  | "list";

function archetypeFor(type: WireframeBlockType): Arch {
  switch (type) {
    case "hero":
      return "hero";
    case "image":
    case "appDemo":
      return "image";
    case "cta":
    case "joinCallout":
    case "bookSession":
      return "button";
    case "testimonials":
      return "quote";
    case "contact":
      return "contact";
    case "footer":
      return "footer";
    case "productGrid":
      return "grid";
    case "featuredProduct":
      return "feature";
    case "servicesCards":
    case "appFeatures":
    case "eventsList":
      return "list";
    case "about":
    case "text":
    case "appConcept":
    case "communityDescription":
    default:
      return "text";
  }
}

const GREY = "rgba(74, 52, 46, 0.14)";
const GREY_DARK = "rgba(74, 52, 46, 0.24)";

function SectionSkeleton({
  type,
  color,
  mini,
}: {
  type: WireframeBlockType;
  color?: string;
  mini?: boolean;
}) {
  const accent = color && /^#([0-9a-fA-F]{6})$/.test(color) ? color : "#E54A62";
  const tint = accent + "26"; // ~15% alpha brand-color wash
  const f = mini ? 0.72 : 1; // scale heights down in the palette
  const h = (px: number) => Math.max(3, Math.round(px * f));

  const line = (w: string, height = 6, dark = false): React.CSSProperties => ({
    display: "block",
    width: w,
    height: h(height),
    borderRadius: 3,
    background: dark ? GREY_DARK : GREY,
  });

  switch (archetypeFor(type)) {
    case "hero":
      return (
        <div
          className="wfb-sk"
          style={{
            background: tint,
            borderRadius: 8,
            padding: `${h(12)}px ${h(14)}px`,
            display: "flex",
            flexDirection: "column",
            gap: h(7),
            alignItems: "flex-start",
          }}
        >
          <span style={line("64%", 10, true)} />
          <span style={line("42%", 6)} />
          <span
            style={{
              marginTop: h(2),
              width: h(66),
              height: h(15),
              borderRadius: 8,
              background: accent,
            }}
          />
        </div>
      );

    case "text":
      return (
        <div className="wfb-sk" style={col(h(6))}>
          <span style={line("52%", 8, true)} />
          <span style={line("100%")} />
          <span style={line("100%")} />
          <span style={line("72%")} />
        </div>
      );

    case "image":
      return (
        <div
          className="wfb-sk"
          style={{
            height: h(58),
            background: GREY,
            borderRadius: 6,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: h(8),
              right: h(10),
              width: h(13),
              height: h(13),
              borderRadius: "50%",
              background: tint,
            }}
          />
          <span
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 0,
              borderBottom: `${h(26)}px solid rgba(74,52,46,0.20)`,
              borderLeft: `${h(34)}px solid transparent`,
              borderRight: `${h(20)}px solid transparent`,
            }}
          />
        </div>
      );

    case "button":
      return (
        <div
          className="wfb-sk"
          style={{ display: "flex", justifyContent: "center", padding: `${h(6)}px 0` }}
        >
          <span
            style={{
              width: h(116),
              height: h(19),
              borderRadius: 10,
              background: accent,
            }}
          />
        </div>
      );

    case "quote":
      return (
        <div className="wfb-sk" style={{ ...col(h(6)), alignItems: "center" }}>
          <span
            style={{
              display: "flex",
              gap: h(4),
            }}
          >
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{
                  width: h(8),
                  height: h(8),
                  borderRadius: "50%",
                  background: tint,
                }}
              />
            ))}
          </span>
          <span style={line("82%")} />
          <span style={line("58%")} />
        </div>
      );

    case "contact":
      return (
        <div className="wfb-sk" style={col(h(7))}>
          <span style={line("46%", 8, true)} />
          <span
            style={{
              height: h(32),
              borderRadius: 6,
              border: `1.5px solid ${GREY}`,
              background: "transparent",
            }}
          />
        </div>
      );

    case "footer":
      return (
        <div
          className="wfb-sk"
          style={{
            height: h(20),
            borderRadius: 5,
            background: GREY,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: h(8),
          }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                width: h(20),
                height: h(5),
                borderRadius: 3,
                background: GREY_DARK,
              }}
            />
          ))}
        </div>
      );

    case "grid":
      return (
        <div
          className="wfb-sk"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: h(6),
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              style={{ height: h(26), borderRadius: 5, background: GREY }}
            />
          ))}
        </div>
      );

    case "feature":
      return (
        <div className="wfb-sk" style={{ display: "flex", gap: h(9) }}>
          <span
            style={{
              width: "40%",
              height: h(54),
              borderRadius: 6,
              background: GREY,
            }}
          />
          <div style={{ ...col(h(6)), flex: 1, justifyContent: "center" }}>
            <span style={line("70%", 8, true)} />
            <span style={line("100%")} />
            <span style={line("84%")} />
            <span
              style={{
                marginTop: h(2),
                width: h(58),
                height: h(14),
                borderRadius: 7,
                background: accent,
              }}
            />
          </div>
        </div>
      );

    case "list":
      return (
        <div className="wfb-sk" style={col(h(7))}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ display: "flex", gap: h(8), alignItems: "center" }}>
              <span
                style={{
                  width: h(22),
                  height: h(22),
                  borderRadius: 5,
                  background: tint,
                  flexShrink: 0,
                }}
              />
              <span style={{ ...col(h(4)), flex: 1 }}>
                <span style={line("58%")} />
                <span style={line("88%")} />
              </span>
            </span>
          ))}
        </div>
      );
  }
}

function col(gap: number): React.CSSProperties {
  return { display: "flex", flexDirection: "column", gap };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
