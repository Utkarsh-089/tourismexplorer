import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import Box from '@mui/material/Box';
import LAND_RINGS from '../data/landOutlines.js';

/**
 * Interactive 3D globe, drawn on a canvas with no third-party renderer and no
 * network requests: coastlines are baked into the bundle and every marker comes
 * from the curated city list.
 *
 * Orthographic projection of a unit sphere. Points are rotated by yaw (spin) and
 * pitch (tilt), then the visible hemisphere (z > 0) is drawn front-to-back.
 */

const DEG = Math.PI / 180;

/** Fixed star field - deterministic so the backdrop never jitters between frames. */
const STARS = (() => {
  let seed = 20260824;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  return Array.from({ length: 90 }, () => ({ x: rand(), y: rand(), r: 0.4 + rand() * 1.1, a: 0.25 + rand() * 0.6 }));
})();
const AUTO_SPIN = 0.085; // degrees per frame
const FRICTION = 0.93;
const MIN_ZOOM = 0.82;
const MAX_ZOOM = 2.1;

function rotate(lat, lon, yaw, pitchRad) {
  const la = lat * DEG;
  const lo = (lon + yaw) * DEG;
  const cl = Math.cos(la);
  const x = cl * Math.sin(lo);
  const y0 = Math.sin(la);
  const z0 = cl * Math.cos(lo);
  const cp = Math.cos(pitchRad);
  const sp = Math.sin(pitchRad);
  return { x, y: y0 * cp - z0 * sp, z: y0 * sp + z0 * cp };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function shortestAngle(from, to) {
  let delta = (to - from) % 360;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return delta;
}

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

export default function Globe3D({
  cities = [],
  selectedSlug = null,
  highlightSlug = null,
  onSelect,
  palette,
  height = 300,
  interactive = true,
  maxLabels = 6,
  label = 'Interactive globe of destinations'
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef({
    yaw: -10,
    pitch: 16,
    zoom: 1,
    velocity: 0.25,
    dragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
    hoverSlug: null,
    markers: [],
    width: 0,
    height: 0,
    tween: null,
    time: 0
  });

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const cityList = useMemo(
    () => cities.filter((c) => Number.isFinite(c?.lat) && Number.isFinite(c?.lon)),
    [cities]
  );

  /** Spin the requested city to the centre of the globe. */
  const focusCity = useCallback((city, { animate = true } = {}) => {
    if (!city) return;
    const s = stateRef.current;
    const targetYaw = s.yaw + shortestAngle(s.yaw, -city.lon);
    const targetPitch = clamp(city.lat, -72, 72);
    if (!animate || reducedMotion) {
      s.yaw = targetYaw;
      s.pitch = targetPitch;
      s.velocity = 0;
      s.tween = null;
      return;
    }
    s.tween = {
      fromYaw: s.yaw,
      fromPitch: s.pitch,
      toYaw: targetYaw,
      toPitch: targetPitch,
      start: performance.now(),
      duration: 780
    };
    s.velocity = 0;
  }, [reducedMotion]);

  // Recentre whenever the selection changes (including selection from a query).
  useEffect(() => {
    const slug = selectedSlug || highlightSlug;
    if (!slug) return;
    const city = cityList.find((c) => c.slug === slug);
    if (city) focusCity(city);
  }, [selectedSlug, highlightSlug, cityList, focusCity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    let frame = 0;
    let disposed = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(160, Math.floor(rect.width));
      const h = Math.max(160, Math.floor(height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current.width = w;
      stateRef.current.height = h;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    const drawStars = (w, h, cx, cy, R, time) => {
      if (!palette.star || palette.star === 'rgba(255,255,255,0)') return;
      for (let i = 0; i < STARS.length; i += 1) {
        const st = STARS[i];
        const x = st.x * w;
        const y = st.y * h;
        // Skip anything the planet would cover anyway.
        if (Math.hypot(x - cx, y - cy) < R * 1.12) continue;
        const twinkle = 0.65 + 0.35 * Math.sin(time / 900 + i);
        ctx.globalAlpha = st.a * twinkle;
        ctx.fillStyle = palette.star;
        ctx.beginPath();
        ctx.arc(x, y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const drawSphere = (cx, cy, R) => {
      // Outer aura, then a tighter atmosphere ring
      const aura = ctx.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.55);
      aura.addColorStop(0, palette.glowOuter || palette.glow);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.55, 0, Math.PI * 2);
      ctx.fill();

      const glow = ctx.createRadialGradient(cx, cy, R * 0.93, cx, cy, R * 1.22);
      glow.addColorStop(0, palette.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2);
      ctx.fill();

      // Ocean, lit from the upper left
      const ocean = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.08, cx, cy, R * 1.02);
      ocean.addColorStop(0, palette.oceanTop);
      ocean.addColorStop(0.55, palette.oceanMid || palette.oceanTop);
      ocean.addColorStop(1, palette.oceanBottom);
      ctx.fillStyle = ocean;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawGraticule = (cx, cy, R, yaw, pitchRad) => {
      ctx.strokeStyle = palette.graticule;
      ctx.lineWidth = 1;
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let drawing = false;
        for (let lat = -85; lat <= 85; lat += 4) {
          const p = rotate(lat, lon, yaw, pitchRad);
          if (p.z <= 0) {
            drawing = false;
            continue;
          }
          const sx = cx + p.x * R;
          const sy = cy - p.y * R;
          if (drawing) ctx.lineTo(sx, sy);
          else {
            ctx.moveTo(sx, sy);
            drawing = true;
          }
        }
        ctx.stroke();
      }
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let drawing = false;
        for (let lon = -180; lon <= 180; lon += 4) {
          const p = rotate(lat, lon, yaw, pitchRad);
          if (p.z <= 0) {
            drawing = false;
            continue;
          }
          const sx = cx + p.x * R;
          const sy = cy - p.y * R;
          if (drawing) ctx.lineTo(sx, sy);
          else {
            ctx.moveTo(sx, sy);
            drawing = true;
          }
        }
        ctx.stroke();
      }
    };

    const drawLand = (cx, cy, R, yaw, pitchRad) => {
      const lit = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.8, cy + R);
      lit.addColorStop(0, palette.landHigh || palette.land);
      lit.addColorStop(1, palette.land);
      ctx.fillStyle = lit;
      ctx.strokeStyle = palette.landEdge;
      ctx.lineWidth = 0.7;
      for (const ring of LAND_RINGS) {
        let anyVisible = false;
        ctx.beginPath();
        for (let i = 0; i < ring.length; i += 2) {
          const p = rotate(ring[i + 1], ring[i], yaw, pitchRad);
          let px = p.x;
          let py = p.y;
          if (p.z <= 0) {
            // Behind the horizon: pin the vertex to the limb so the silhouette
            // stays closed instead of folding across the disc.
            const len = Math.hypot(px, py) || 1;
            px /= len;
            py /= len;
          } else {
            anyVisible = true;
          }
          const sx = cx + px * R;
          const sy = cy - py * R;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        if (!anyVisible) continue;
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    };

    const drawShading = (cx, cy, R) => {
      const shade = ctx.createRadialGradient(cx - R * 0.45, cy - R * 0.5, R * 0.15, cx, cy, R * 1.05);
      shade.addColorStop(0, 'rgba(255,255,255,0.18)');
      shade.addColorStop(0.45, 'rgba(0,0,0,0)');
      shade.addColorStop(1, palette.shadow);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Specular sheen
      const sheen = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.52, 0, cx - R * 0.42, cy - R * 0.52, R * 0.75);
      sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = palette.limb;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
    };

    const drawMarkers = (cx, cy, R, yaw, pitchRad, time) => {
      const s = stateRef.current;
      const projected = [];
      for (const city of cityList) {
        const p = rotate(city.lat, city.lon, yaw, pitchRad);
        if (p.z <= 0.06) continue;
        projected.push({
          city,
          x: cx + p.x * R,
          y: cy - p.y * R,
          z: p.z
        });
      }
      projected.sort((a, b) => a.z - b.z);
      s.markers = projected;

      const labelled = [];
      const pulse = 0.5 + 0.5 * Math.sin(time / 420);

      for (const m of projected) {
        const isSelected = m.city.slug === selectedSlug;
        const isHighlight = m.city.slug === highlightSlug;
        const isHover = m.city.slug === s.hoverSlug;
        const base = 1.9 + 2.4 * m.z;
        const r = isSelected || isHover ? base * 1.35 : base;
        const color = isSelected || isHighlight ? palette.markerSelected : palette.marker;

        if (isSelected || isHighlight) {
          ctx.beginPath();
          ctx.arc(m.x, m.y, r + 4 + pulse * 5, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.18 * (1 - pulse * 0.6) + 0.08;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        ctx.beginPath();
        ctx.arc(m.x, m.y, r + 1.6, 0, Math.PI * 2);
        ctx.fillStyle = palette.markerCore;
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.beginPath();
        ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        const wantsLabel =
          isSelected || isHighlight || isHover || (maxLabels > 1 && m.z > 0.9);
        if (wantsLabel && labelled.length < maxLabels) {
          const text = m.city.name;
          ctx.font = '600 11px "Inter", system-ui, sans-serif';
          const w = ctx.measureText(text).width + 10;
          const h = 17;
          let lx = m.x + r + 6;
          let ly = m.y - h / 2;
          if (lx + w > cx + R * 1.25) lx = m.x - r - 6 - w;
          const collides = labelled.some(
            (b) => Math.abs(b.lx - lx) < Math.max(b.w, w) * 0.75 && Math.abs(b.ly - ly) < h + 3
          );
          if (!collides) {
            labelled.push({ lx, ly, w });
            ctx.fillStyle = palette.labelBg;
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') ctx.roundRect(lx, ly, w, h, 8);
            else ctx.rect(lx, ly, w, h);
            ctx.fill();
            ctx.fillStyle = palette.label;
            ctx.textBaseline = 'middle';
            ctx.fillText(text, lx + 5, ly + h / 2 + 0.5);
          }
        }
      }
    };

    const render = (now) => {
      if (disposed) return;
      const s = stateRef.current;
      s.time = now;

      if (s.tween) {
        const t = clamp((now - s.tween.start) / s.tween.duration, 0, 1);
        const e = easeInOut(t);
        s.yaw = s.tween.fromYaw + (s.tween.toYaw - s.tween.fromYaw) * e;
        s.pitch = s.tween.fromPitch + (s.tween.toPitch - s.tween.fromPitch) * e;
        if (t >= 1) s.tween = null;
      } else if (!s.dragging) {
        if (Math.abs(s.velocity) > 0.01) {
          s.yaw += s.velocity;
          s.velocity *= FRICTION;
        } else if (!reducedMotion && !s.hoverSlug && !selectedSlug) {
          s.yaw += AUTO_SPIN;
        }
      }

      const w = s.width;
      const h = s.height;
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w * 0.46, h * 0.44) * s.zoom;
      const pitchRad = s.pitch * DEG;

      ctx.clearRect(0, 0, w, h);
      drawStars(w, h, cx, cy, R, now);
      drawSphere(cx, cy, R);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();
      drawGraticule(cx, cy, R, s.yaw, pitchRad);
      drawLand(cx, cy, R, s.yaw, pitchRad);
      drawShading(cx, cy, R);
      ctx.restore();

      drawMarkers(cx, cy, R, s.yaw, pitchRad, now);
      frame = requestAnimationFrame(render);
    };

    frame = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [cityList, height, palette, reducedMotion, selectedSlug, highlightSlug, maxLabels]);

  const hitTest = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best = null;
    let bestDist = 16;
    for (const m of stateRef.current.markers) {
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = m.city;
      }
    }
    return best;
  }, []);

  const onPointerDown = (event) => {
    if (!interactive) return;
    const s = stateRef.current;
    s.dragging = true;
    s.pointerId = event.pointerId;
    s.lastX = event.clientX;
    s.lastY = event.clientY;
    s.movedPx = 0;
    s.tween = null;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event) => {
    if (!interactive) return;
    const s = stateRef.current;
    if (s.dragging) {
      const dx = event.clientX - s.lastX;
      const dy = event.clientY - s.lastY;
      s.lastX = event.clientX;
      s.lastY = event.clientY;
      s.movedPx += Math.abs(dx) + Math.abs(dy);
      const speed = 0.32 / s.zoom;
      s.yaw += dx * speed;
      s.pitch = clamp(s.pitch - dy * speed, -82, 82);
      s.velocity = dx * speed * 0.5;
      return;
    }
    const hit = hitTest(event.clientX, event.clientY);
    const nextSlug = hit ? hit.slug : null;
    if (nextSlug !== s.hoverSlug) {
      s.hoverSlug = nextSlug;
      const canvas = canvasRef.current;
      if (canvas) canvas.style.cursor = nextSlug ? 'pointer' : 'grab';
    }
  };

  const endDrag = (event) => {
    const s = stateRef.current;
    if (!s.dragging) return;
    s.dragging = false;
    event.currentTarget.releasePointerCapture?.(s.pointerId);
    s.pointerId = null;
    if (s.movedPx < 6) {
      const hit = hitTest(event.clientX, event.clientY);
      if (hit && onSelect) onSelect(hit);
    }
  };

  const onWheel = (event) => {
    if (!interactive) return;
    event.preventDefault();
    const s = stateRef.current;
    s.zoom = clamp(s.zoom * (event.deltaY > 0 ? 0.94 : 1.06), MIN_ZOOM, MAX_ZOOM);
  };

  const onKeyDown = (event) => {
    const s = stateRef.current;
    const step = event.shiftKey ? 18 : 6;
    if (event.key === 'ArrowLeft') s.yaw -= step;
    else if (event.key === 'ArrowRight') s.yaw += step;
    else if (event.key === 'ArrowUp') s.pitch = clamp(s.pitch + step, -82, 82);
    else if (event.key === 'ArrowDown') s.pitch = clamp(s.pitch - step, -82, 82);
    else if (event.key === 'Enter' || event.key === ' ') {
      // Pick whatever sits closest to the centre of the disc.
      const cx = s.width / 2;
      const cy = s.height / 2;
      let best = null;
      let bestDist = Infinity;
      for (const m of s.markers) {
        const d = Math.hypot(m.x - cx, m.y - cy);
        if (d < bestDist) {
          bestDist = d;
          best = m.city;
        }
      }
      if (best && onSelect) onSelect(best);
    } else return;
    event.preventDefault();
    s.tween = null;
    s.velocity = 0;
  };

  return (
    <Box
      ref={wrapRef}
      sx={{
        position: 'relative',
        width: '100%',
        height,
        userSelect: 'none',
        touchAction: 'none'
      }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`${label}. ${cityList.length} destinations. Use the destination list below for keyboard access.`}
        tabIndex={interactive ? 0 : -1}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={(event) => {
          stateRef.current.hoverSlug = null;
          endDrag(event);
        }}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        style={{ display: 'block', cursor: interactive ? 'grab' : 'default', outline: 'none' }}
      />
    </Box>
  );
}
