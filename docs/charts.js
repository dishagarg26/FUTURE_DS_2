/**
 * Lightweight, zero-dependency SVG chart renderers with shared tooltip support.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

const PALETTE = [
  "#1b6b45",
  "#0d9488",
  "#0284c7",
  "#2563eb",
  "#65a30d",
  "#d97706",
  "#7c3aed",
  "#64748b",
];

function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = text;
  return node;
}

function attachTooltip(target, tooltipEl, getHtml) {
  target.addEventListener("mouseenter", (ev) => {
    tooltipEl.innerHTML = getHtml();
    tooltipEl.hidden = false;
    moveTooltip(ev, tooltipEl);
  });
  target.addEventListener("mousemove", (ev) => moveTooltip(ev, tooltipEl));
  target.addEventListener("mouseleave", () => {
    tooltipEl.hidden = true;
  });
}

function moveTooltip(ev, tooltipEl) {
  const offset = 14;
  const x = Math.min(window.innerWidth - 270, ev.clientX + offset);
  const y = Math.min(window.innerHeight - 90, ev.clientY + offset);
  tooltipEl.style.left = `${Math.max(8, x)}px`;
  tooltipEl.style.top = `${Math.max(8, y)}px`;
}

export function renderEmpty(host, message = "No matching records for the current filters.") {
  host.innerHTML = `<div class="empty-state">${message}</div>`;
}

/**
 * Horizontal bar chart for categorical comparisons (product spend, channels, countries).
 */
export function renderHorizontalBars(host, items, { tooltipEl, formatValue, onClick, activeKey }) {
  host.innerHTML = "";
  if (!items.length) return renderEmpty(host);

  const total = items.reduce((s, d) => s + d.value, 0);
  const maxVal = Math.max(...items.map((d) => d.value), 1);
  const rowHeight = 34;
  const labelWidth = 108;
  const valueWidth = 112;
  const chartWidth = 560;
  const barAreaWidth = chartWidth - labelWidth - valueWidth;
  const height = items.length * rowHeight + 12;

  const svg = el("svg", {
    viewBox: `0 0 ${chartWidth} ${height}`,
    class: "chart-svg",
    role: "img",
  });

  items.forEach((item, idx) => {
    const y = idx * rowHeight + 6;
    const barW = Math.max(2, (item.value / maxVal) * barAreaWidth);
    const pct = total > 0 ? ((item.value * 100) / total).toFixed(1) : "0.0";
    const color = item.color || PALETTE[idx % PALETTE.length];
    const isDimmed = activeKey && activeKey !== "ALL" && activeKey !== item.key;

    const group = el("g", {
      class: onClick ? "interactive-shape" : "",
      opacity: isDimmed ? "0.4" : "1",
    });

    group.appendChild(
      el(
        "text",
        {
          x: labelWidth - 10,
          y: y + 16,
          "text-anchor": "end",
          "font-size": "12.5",
          "font-weight": "600",
          fill: "#132a1e",
        },
        item.label
      )
    );

    group.appendChild(
      el("rect", {
        x: labelWidth,
        y: y + 3,
        width: barAreaWidth,
        height: 19,
        rx: 5,
        fill: "#eef5f0",
      })
    );

    const bar = el("rect", {
      x: labelWidth,
      y: y + 3,
      width: barW,
      height: 19,
      rx: 5,
      fill: color,
    });
    group.appendChild(bar);

    group.appendChild(
      el(
        "text",
        {
          x: labelWidth + barAreaWidth + 8,
          y: y + 16,
          "font-size": "12",
          "font-weight": "600",
          fill: "#344e41",
        },
        `${formatValue(item.value)} (${pct}%)`
      )
    );

    attachTooltip(group, tooltipEl, () => {
      const extra = item.extra ? `<br/>${item.extra}` : "";
      return `<strong>${item.label}</strong><br/>${formatValue(item.value)} (${pct}%)${extra}`;
    });

    if (onClick) {
      group.addEventListener("click", () => onClick(item.key));
    }

    svg.appendChild(group);
  });

  host.appendChild(svg);
}

/**
 * Vertical column chart (campaign rates, complaint average spend).
 */
export function renderVerticalBars(host, items, { tooltipEl, formatValue, ySuffix = "" }) {
  host.innerHTML = "";
  if (!items.length) return renderEmpty(host);

  const width = 520;
  const height = 225;
  const pad = { top: 24, right: 16, bottom: 38, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const maxVal = Math.max(...items.map((d) => d.value), 1) * 1.15;

  const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, class: "chart-svg", role: "img" });

  // Horizontal gridlines.
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal * i) / 4;
    const y = pad.top + plotH - (val / maxVal) * plotH;
    svg.appendChild(
      el("line", { x1: pad.left, y1: y, x2: width - pad.right, y2: y, stroke: "#e2ece5" })
    );
    svg.appendChild(
      el(
        "text",
        {
          x: pad.left - 8,
          y: y + 4,
          "text-anchor": "end",
          "font-size": "11",
          fill: "#4b6858",
        },
        `${Math.round(val)}${ySuffix}`
      )
    );
  }

  const slotW = plotW / items.length;
  const barW = Math.min(68, slotW * 0.56);

  items.forEach((item, idx) => {
    const barH = Math.max(2, (item.value / maxVal) * plotH);
    const x = pad.left + idx * slotW + (slotW - barW) / 2;
    const y = pad.top + plotH - barH;
    const color = item.color || PALETTE[idx % PALETTE.length];

    const g = el("g", { class: "interactive-shape" });
    g.appendChild(el("rect", { x, y, width: barW, height: barH, rx: 5, fill: color }));
    g.appendChild(
      el(
        "text",
        {
          x: x + barW / 2,
          y: y - 6,
          "text-anchor": "middle",
          "font-size": "11.5",
          "font-weight": "700",
          fill: "#132a1e",
        },
        formatValue(item.value)
      )
    );
    g.appendChild(
      el(
        "text",
        {
          x: x + barW / 2,
          y: height - 14,
          "text-anchor": "middle",
          "font-size": "11.5",
          "font-weight": "600",
          fill: "#344e41",
        },
        item.label
      )
    );

    attachTooltip(g, tooltipEl, () => {
      const extra = item.extra ? `<br/>${item.extra}` : "";
      return `<strong>${item.label}</strong><br/>${formatValue(item.value)}${extra}`;
    });

    svg.appendChild(g);
  });

  host.appendChild(svg);
}

/**
 * Interactive Donut chart + legend for Education & Marital Status breakdowns.
 */
export function renderDonut(host, items, { tooltipEl, formatValue, onClick, activeKey }) {
  host.innerHTML = "";
  const total = items.reduce((s, d) => s + d.value, 0);
  if (!items.length || total === 0) return renderEmpty(host);

  const wrap = document.createElement("div");
  wrap.className = "donut-wrap";

  const svg = el("svg", { viewBox: "0 0 180 180", class: "donut-svg", role: "img" });
  const cx = 90;
  const cy = 90;
  const r = 68;
  const strokeWidth = 30;
  const circumference = 2 * Math.PI * r;

  let offset = 0;
  const legend = document.createElement("ul");
  legend.className = "legend-list";

  items.forEach((item, idx) => {
    const frac = item.value / total;
    const pct = (frac * 100).toFixed(1);
    const color = PALETTE[idx % PALETTE.length];
    const dash = Math.max(0, frac * circumference);
    const isDimmed = activeKey && activeKey !== "ALL" && activeKey !== item.key;

    const circle = el("circle", {
      cx,
      cy,
      r,
      fill: "none",
      stroke: color,
      "stroke-width": strokeWidth,
      "stroke-dasharray": `${dash} ${circumference}`,
      "stroke-dashoffset": -offset,
      transform: `rotate(-90 ${cx} ${cy})`,
      class: onClick ? "interactive-shape" : "",
      opacity: isDimmed ? "0.35" : "1",
    });

    attachTooltip(circle, tooltipEl, () => {
      return `<strong>${item.label}</strong><br/>${formatValue(item.value)} (${pct}%)`;
    });
    if (onClick) circle.addEventListener("click", () => onClick(item.key));
    svg.appendChild(circle);
    offset += dash;

    const li = document.createElement("li");
    li.className = `legend-item${onClick ? " clickable" : ""}${activeKey === item.key ? " active" : ""}`;
    li.innerHTML = `
      <span class="legend-left">
        <span class="legend-dot" style="background:${color}"></span>
        <span>${item.label}</span>
      </span>
      <span class="legend-val">${pct}%</span>
    `;
    if (onClick) li.addEventListener("click", () => onClick(item.key));
    legend.appendChild(li);
  });

  svg.appendChild(
    el(
      "text",
      {
        x: cx,
        y: cy + 4,
        "text-anchor": "middle",
        "font-size": "13",
        "font-weight": "700",
        fill: "#132a1e",
      },
      formatValue(total)
    )
  );

  wrap.appendChild(svg);
  wrap.appendChild(legend);
  host.appendChild(wrap);
}

/**
 * Area + line time-series chart for Cohort Purchases over Enrollment Month.
 */
export function renderLineArea(host, items, { tooltipEl, formatValue }) {
  host.innerHTML = "";
  if (!items.length) return renderEmpty(host);

  const width = 680;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 44, left: 50 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const maxVal = Math.max(...items.map((d) => d.value), 1) * 1.15;

  const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, class: "chart-svg", role: "img" });

  for (let i = 0; i <= 4; i++) {
    const val = (maxVal * i) / 4;
    const y = pad.top + plotH - (val / maxVal) * plotH;
    svg.appendChild(
      el("line", { x1: pad.left, y1: y, x2: width - pad.right, y2: y, stroke: "#e2ece5" })
    );
    svg.appendChild(
      el(
        "text",
        { x: pad.left - 8, y: y + 4, "text-anchor": "end", "font-size": "11", fill: "#4b6858" },
        val >= 1000 ? `${(val / 1000).toFixed(1)}K` : String(Math.round(val))
      )
    );
  }

  const points = items.map((d, idx) => {
    const x =
      items.length === 1 ? pad.left + plotW / 2 : pad.left + (idx / (items.length - 1)) * plotW;
    const y = pad.top + plotH - (d.value / maxVal) * plotH;
    return { ...d, x, y };
  });

  if (points.length > 1) {
    const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
    const areaPath = `${linePath} L${points[points.length - 1].x},${pad.top + plotH} L${points[0].x},${pad.top + plotH} Z`;
    svg.appendChild(el("path", { d: areaPath, fill: "rgba(13, 148, 136, 0.16)" }));
    svg.appendChild(
      el("path", {
        d: linePath,
        fill: "none",
        stroke: "#0d9488",
        "stroke-width": "2.6",
        "stroke-linejoin": "round",
      })
    );
  }

  const labelStep = items.length > 14 ? 3 : 1;
  points.forEach((p, idx) => {
    if (idx % labelStep === 0 || idx === points.length - 1) {
      svg.appendChild(
        el(
          "text",
          {
            x: p.x,
            y: height - 15,
            "text-anchor": "middle",
            "font-size": "10.5",
            fill: "#4b6858",
          },
          p.label
        )
      );
    }

    const dot = el("circle", {
      cx: p.x,
      cy: p.y,
      r: 4.5,
      fill: "#1b6b45",
      stroke: "#ffffff",
      "stroke-width": "1.5",
      class: "interactive-shape",
    });
    attachTooltip(dot, tooltipEl, () => {
      return `<strong>${p.label}</strong><br/>Purchases: ${formatValue(p.value)}<br/>Customers enrolled: ${p.customers}`;
    });
    svg.appendChild(dot);
  });

  host.appendChild(svg);
}
