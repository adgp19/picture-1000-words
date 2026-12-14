"use client";

export default function PrintLine({ children, direction }) {
  function navigate(event) {
    const grid = event.currentTarget;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const step = direction === "rtl" ? -1 : 1;
    const index = Array.from(grid.children).indexOf(event.target);
    const next = {
      ArrowRight: index + step, ArrowLeft: index - step,
      ArrowUp: index - cols, ArrowDown: index + cols,
      Home: 0, End: grid.children.length - 1,
    }[event.key];
    if (typeof next !== "number" || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    grid.children[next]?.focus();
  }

  return (
    <div className="print-line" id="prints" dir={direction} onKeyDown={navigate}>
      {children}
    </div>
  );
}
