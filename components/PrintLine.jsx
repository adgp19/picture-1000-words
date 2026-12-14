"use client";

import { useEffect, useRef, useState } from "react";

export default function PrintLine({ children, direction, count }) {
  const line = useRef(null);
  const [range, setRange] = useState([0, 0]);
  const [edges, setEdges] = useState([true, true]);
  const rtl = direction === "rtl";

  useEffect(() => {
    const el = line.current;
    function measure() {
      const width = el.firstElementChild.offsetWidth;
      const step = width + parseFloat(getComputedStyle(el).columnGap);
      const left = Math.abs(el.scrollLeft);
      const first = Math.round(left / step);
      const padding = parseFloat(getComputedStyle(el).paddingInlineStart);
      const last = Math.floor((left + el.clientWidth - padding - width + 2) / step);
      const end = Math.min(count, Math.max(first + 1, last + 1));
      setRange([first, end]);
      setEdges([left < 2, left + el.clientWidth >= el.scrollWidth - 2]);
    }
    // Native horizontal gestures pass through. Release the page at either end.
    function wheel(event) {
      if (event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > 0) return;
      const position = Math.abs(el.scrollLeft);
      if (event.deltaY < 0 ? position <= 1 : position >= el.scrollWidth - el.clientWidth - 1) return;
      event.preventDefault();
      el.scrollBy({ left: (rtl ? -1 : 1) * event.deltaY * (event.deltaMode ? 32 : 1), behavior: "instant" });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(el.firstElementChild);
    el.addEventListener("scroll", measure);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
      el.removeEventListener("wheel", wheel);
    };
  }, [count, rtl]);

  function move(delta) {
    const el = line.current;
    const step = el.firstElementChild.offsetWidth + parseFloat(getComputedStyle(el).columnGap);
    const left = Math.abs(el.scrollLeft);
    // Snap positions include each print's rotation, so allow a small offset.
    const target = Math.round(left / step) + delta;
    el.scrollTo({ left: (rtl ? -1 : 1) * step * target });
  }

  function navigate(event) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const delta = (event.key === "ArrowRight") !== rtl ? 1 : -1;
    const index = Array.from(line.current.children).indexOf(event.target);
    const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : index + delta;
    line.current.children[next]?.focus({ preventScroll: true });
    line.current.children[next]?.scrollIntoView({ block: "nearest", inline: "center" });
  }

  return (
    <div className="dryer">
      <div className="print-line" id="prints" ref={line} onKeyDown={navigate}>
        {children}
      </div>
      <div className="transport">
        <button type="button" aria-controls="prints" aria-label="Previous photograph"
          disabled={edges[0]} onClick={() => move(-1)}>←</button>
        <div className="frames" aria-hidden="true">
          {Array.from({length: count}, (_, i) => (
            <span key={i} className={i >= range[0] && i < range[1] ? "lit" : ""} />
          ))}
        </div>
        <button type="button" aria-controls="prints" aria-label="Next photograph"
          disabled={edges[1]} onClick={() => move(1)}>→</button>
      </div>
    </div>
  );
}
