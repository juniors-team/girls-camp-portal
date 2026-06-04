"use client";

/**
 * WireframeBuilder — drag-and-drop block stack for Day 3.
 *
 * Left/top: the stack of blocks she's placing on her wireframe.
 *   Each block is sortable (HTML5 DnD via @dnd-kit/sortable).
 *   Click ✏ to rename the title. Click ✕ to remove.
 *
 * Right/bottom: the palette of available block types.
 *   Filtered by the picked brandKind (universal + that kind's).
 *   Tap a palette item to APPEND that block to the stack.
 *
 * Stack changes call onChange — Day 3 view debounces server saves on top.
 */

import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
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
  type WireframeBlock,
  type WireframeBlockType,
} from "@/lib/day-3-types";
import "./WireframeBuilder.css";

type Props = {
  blocks: WireframeBlock[];
  brandKind: BrandKind | null;
  disabled?: boolean;
  onChange: (next: WireframeBlock[]) => void;
};

export function WireframeBuilder({
  blocks,
  brandKind,
  disabled,
  onChange,
}: Props) {
  const palette = availablePalette(brandKind);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = blocks.findIndex((b) => b.id === active.id);
    const newIndex = blocks.findIndex((b) => b.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onChange(arrayMove(blocks, oldIndex, newIndex));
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
    <div className="wfb-shell">
      {/* ── Canvas (stack) ── */}
      <div className="wfb-canvas">
        <p className="wfb-canvas-label">Your wireframe — top to bottom</p>
        {blocks.length === 0 ? (
          <div className="wfb-empty">
            Pick blocks from the palette →<br />
            They stack here. Drag to reorder.
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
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
                    disabled={disabled}
                    onRemove={() => removeBlock(b.id)}
                    onRename={(t) => renameBlock(b.id, t)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* ── Palette ── */}
      <div className="wfb-palette">
        <p className="wfb-palette-label">Tap to add ↓</p>
        <ul className="wfb-palette-list">
          {palette.map((p) => (
            <li key={p.type}>
              <button
                type="button"
                className={`wfb-palette-item${p.brandKind ? " is-kind" : ""}`}
                onClick={() => addBlock(p.type)}
                disabled={disabled}
                title={p.helper}
              >
                <span className="wfb-palette-emoji" aria-hidden>
                  {p.emoji}
                </span>
                <span className="wfb-palette-text">
                  <span className="wfb-palette-name">{p.label}</span>
                  <span className="wfb-palette-helper">{p.helper}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────

type StackItemProps = {
  block: WireframeBlock;
  index: number;
  disabled?: boolean;
  onRemove: () => void;
  onRename: (title: string) => void;
};

function StackItem({
  block,
  index,
  disabled,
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
    cursor: disabled ? "default" : "grab",
  };

  return (
    <li ref={setNodeRef} style={style} className="wfb-item">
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
      <span className="wfb-item-emoji" aria-hidden>
        {def?.emoji ?? "🧱"}
      </span>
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
        aria-label="Remove block"
        disabled={disabled}
      >
        ✕
      </button>
    </li>
  );
}
