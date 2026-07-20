/**
 * Fantasy Tower Defense for Dummies — shared utilities.
 * Works in browser and Node (for pure-logic tests).
 */
(function (root) {
  'use strict';

  const FTDD = root.FTDD || (root.FTDD = {});

  FTDD.VERSION = '1.0.0';
  FTDD.SAVE_KEY = 'ftdd_save_v1';

  FTDD.clamp = function (v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  };

  FTDD.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  FTDD.dist = function (ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  };

  FTDD.dist2 = function (ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    return dx * dx + dy * dy;
  };

  FTDD.rand = function (lo, hi) {
    return lo + Math.random() * (hi - lo);
  };

  FTDD.randInt = function (lo, hi) {
    return Math.floor(FTDD.rand(lo, hi + 1));
  };

  FTDD.pick = function (arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  };

  FTDD.deepClone = function (obj) {
    return JSON.parse(JSON.stringify(obj));
  };

  FTDD.uid = (function () {
    let n = 1;
    return function () {
      return n++;
    };
  })();

  FTDD.resetUid = function () {
    // re-bind via counter reset — tests may call this
    let n = 1;
    FTDD.uid = function () {
      return n++;
    };
  };

  /** Format number with optional k suffix */
  FTDD.fmt = function (n) {
    if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
    return String(Math.floor(n));
  };

  /**
   * Simple event bus
   */
  FTDD.createBus = function () {
    const listeners = {};
    return {
      on(evt, fn) {
        (listeners[evt] || (listeners[evt] = [])).push(fn);
        return () => {
          listeners[evt] = (listeners[evt] || []).filter((f) => f !== fn);
        };
      },
      emit(evt, data) {
        (listeners[evt] || []).forEach((fn) => {
          try {
            fn(data);
          } catch (e) {
            if (typeof console !== 'undefined') console.error(e);
          }
        });
      },
      clear() {
        Object.keys(listeners).forEach((k) => delete listeners[k]);
      },
    };
  };

  /**
   * Export for Node tests without polluting browser globals further
   */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
