/**
 * Path following utilities — pure logic, no DOM.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  /**
   * Precompute segment lengths for a polyline path.
   * @param {{x:number,y:number}[]} points
   */
  FTDD.buildPath = function (points) {
    const segs = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const len = FTDD.dist(a.x, a.y, b.x, b.y);
      segs.push({ a, b, len, start: total });
      total += len;
    }
    return { points: points.slice(), segs, totalLength: total };
  };

  /**
   * Position along path at distance `dist` from start.
   * @returns {{x,y,angle,done}}
   */
  FTDD.positionOnPath = function (path, dist) {
    if (dist >= path.totalLength) {
      const last = path.points[path.points.length - 1];
      const prev = path.points[path.points.length - 2] || last;
      return {
        x: last.x,
        y: last.y,
        angle: Math.atan2(last.y - prev.y, last.x - prev.x),
        done: true,
      };
    }
    if (dist <= 0) {
      const a = path.points[0];
      const b = path.points[1] || a;
      return { x: a.x, y: a.y, angle: Math.atan2(b.y - a.y, b.x - a.x), done: false };
    }
    for (let i = 0; i < path.segs.length; i++) {
      const s = path.segs[i];
      if (dist <= s.start + s.len) {
        const t = s.len > 0 ? (dist - s.start) / s.len : 0;
        return {
          x: FTDD.lerp(s.a.x, s.b.x, t),
          y: FTDD.lerp(s.a.y, s.b.y, t),
          angle: Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x),
          done: false,
        };
      }
    }
    const last = path.points[path.points.length - 1];
    return { x: last.x, y: last.y, angle: 0, done: true };
  };

  /**
   * Minimum distance from point to path polyline.
   */
  FTDD.distToPath = function (path, x, y) {
    let best = Infinity;
    for (let i = 0; i < path.segs.length; i++) {
      const s = path.segs[i];
      const d = distToSegment(x, y, s.a.x, s.a.y, s.b.x, s.b.y);
      if (d < best) best = d;
    }
    return best;
  };

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return FTDD.dist(px, py, x1, y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / len2;
    t = FTDD.clamp(t, 0, 1);
    return FTDD.dist(px, py, x1 + t * dx, y1 + t * dy);
  }

  /**
   * Valid tower placement: not on path (min clearance), not too close to other towers, in bounds.
   */
  FTDD.canPlaceTower = function (path, x, y, towers, opts) {
    opts = opts || {};
    // Slightly forgiving clearance so beginners can place beside the path more easily
    const pathClear = opts.pathClearance != null ? opts.pathClearance : 30;
    const towerClear = opts.towerClearance != null ? opts.towerClearance : 36;
    const margin = opts.margin != null ? opts.margin : 20;
    const width = opts.width != null ? opts.width : 960;
    const height = opts.height != null ? opts.height : 540;

    if (x < margin || y < margin || x > width - margin || y > height - margin) {
      return { ok: false, reason: 'bounds' };
    }
    if (FTDD.distToPath(path, x, y) < pathClear) {
      return { ok: false, reason: 'path' };
    }
    for (let i = 0; i < (towers || []).length; i++) {
      const t = towers[i];
      if (FTDD.dist(x, y, t.x, t.y) < towerClear) {
        return { ok: false, reason: 'tower' };
      }
    }
    return { ok: true };
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
