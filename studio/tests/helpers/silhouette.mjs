// Silhouette masks of built outfits, for tests: a node scanline rasteriser of the garment
// meshes only (never the mannequin), projected from the front, the side or the back, at
// 2 mm a pixel on a fixed frame, so masks of different looks line up pixel for pixel.
//   front: x across (the viewer's right is +x, the wearer's left), y up
//   side:  seen from the wearer's left (+x): the front of the body (+z) on the viewer's left
//   back:  seen from behind (x mirrored)
import { createHash } from 'node:crypto';

export const RES_CM = 0.2;
export const FRAME = Object.freeze({ x0: -80, x1: 80, y0: -2, y1: 200 });

/** Garment geometry of a buildOutfit result (or a list of its modules): cloth and trims. */
export function garmentMeshes(outfit, { trims = true, kinds = null } = {}) {
  const mods = Array.isArray(outfit) ? outfit : (outfit && outfit.modules) || [];
  const out = [];
  for (const m of mods) {
    if (kinds && !kinds.includes(m.kind)) continue;
    out.push({ positions: m.mesh.positions, indices: m.mesh.indices, kind: m.kind });
    if (trims) for (const t of Object.values(m.trims || {})) out.push({ positions: t.positions, indices: t.indices, kind: m.kind });
  }
  return out;
}

const project = {
  front: (x, y, z) => [x, y],
  back: (x, y, z) => [-x, y],
  side: (x, y, z) => [-z, y],
};

/** Rasterise into a mask {w, h, data: Uint8Array (1 = cloth), res, frame}. */
export function rasterise(outfit, view = 'front', opts = {}) {
  const res = opts.res || RES_CM;
  const F = opts.frame || FRAME;
  const w = Math.round((F.x1 - F.x0) / res); const h = Math.round((F.y1 - F.y0) / res);
  const data = new Uint8Array(w * h);
  const proj = project[view] || project.front;
  for (const g of garmentMeshes(outfit, opts)) {
    const P = g.positions; const I = g.indices;
    for (let q = 0; q < I.length; q += 3) {
      const pts = [I[q], I[q + 1], I[q + 2]].map((i) => {
        const [u, v] = proj(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
        return [(u - F.x0) / res, (F.y1 - v) / res]; // pixel coordinates, y down
      });
      fillTriangle(data, w, h, pts);
    }
  }
  return { w, h, data, res, frame: F };
}

function fillTriangle(data, w, h, [a, b, c]) {
  if (![a, b, c].every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) return;
  const yMin = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
  const yMax = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  const edges = [[a, b], [b, c], [c, a]];
  for (let y = yMin; y <= yMax; y++) {
    const yc = y + 0.5;
    let lo = Infinity; let hi = -Infinity;
    for (const [p, r] of edges) {
      if ((p[1] <= yc && r[1] > yc) || (r[1] <= yc && p[1] > yc)) {
        const x = p[0] + ((yc - p[1]) / (r[1] - p[1])) * (r[0] - p[0]);
        lo = Math.min(lo, x); hi = Math.max(hi, x);
      }
    }
    if (!(hi >= lo)) {
      // a sliver thinner than a pixel row: mark its span on the row it touches
      const ys = [a, b, c].filter((p) => Math.floor(p[1]) === y);
      if (!ys.length) continue;
      lo = Math.min(...ys.map((p) => p[0])); hi = Math.max(...ys.map((p) => p[0]));
    }
    const x0 = Math.max(0, Math.floor(lo + 0.5)); const x1 = Math.min(w - 1, Math.floor(hi - 0.5));
    const row = y * w;
    if (x1 < x0) { const xm = Math.min(w - 1, Math.max(0, Math.floor((lo + hi) / 2))); data[row + xm] = 1; continue; }
    for (let x = x0; x <= x1; x++) data[row + x] = 1;
  }
}

/** Intersection over union of two masks on the same frame. */
export function iou(a, b) {
  let i = 0; let u = 0;
  for (let k = 0; k < a.data.length; k++) { const p = a.data[k]; const q = b.data[k]; if (p || q) u++; if (p && q) i++; }
  return u ? i / u : 1;
}

/** The mask mirrored left to right about x = 0 (the frame is symmetric). */
export function mirror(m) {
  const out = new Uint8Array(m.data.length);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) out[y * m.w + (m.w - 1 - x)] = m.data[y * m.w + x];
  return { ...m, data: out };
}

/** Width of cloth (cm) across the row at height yCm: from its leftmost to its rightmost pixel. */
export function widthAt(m, yCm) {
  const y = Math.round((m.frame.y1 - yCm) / m.res);
  if (y < 0 || y >= m.h) return 0;
  let lo = -1; let hi = -1;
  for (let x = 0; x < m.w; x++) if (m.data[y * m.w + x]) { if (lo < 0) lo = x; hi = x; }
  return lo < 0 ? 0 : (hi - lo + 1) * m.res;
}

/** Lowest height (cm) of cloth in the mask, optionally within a band of x (cm). */
export function lowestY(m, { xMin = -Infinity, xMax = Infinity } = {}) {
  for (let y = m.h - 1; y >= 0; y--) {
    for (let x = 0; x < m.w; x++) {
      const xc = m.frame.x0 + (x + 0.5) * m.res;
      if (xc < xMin || xc > xMax) continue;
      if (m.data[y * m.w + x]) return m.frame.y1 - (y + 0.5) * m.res;
    }
  }
  return NaN;
}

/** Cloth area in cm². */
export function area(m) { let n = 0; for (const v of m.data) n += v; return n * m.res * m.res; }

/** A hash of every garment vertex position (to 0.001 cm): equal when the geometry is equal. */
export function positionHash(outfit) {
  const h = createHash('sha256');
  for (const g of garmentMeshes(outfit, { trims: true })) {
    const q = new Int32Array(g.positions.length);
    for (let i = 0; i < q.length; i++) q[i] = Math.round(g.positions[i] * 1000);
    h.update(Buffer.from(q.buffer));
  }
  return h.digest('hex');
}

/** A mask as a PGM image (for looking at a failing case). */
export function toPGM(m) {
  const head = Buffer.from(`P5\n${m.w} ${m.h}\n255\n`);
  const body = Buffer.alloc(m.w * m.h);
  for (let k = 0; k < body.length; k++) body[k] = m.data[k] ? 0 : 255;
  return Buffer.concat([head, body]);
}

/**
 * The six example looks of the final plan (section 11), as pieces with cuts, for tests
 * until config.js PRESETS carries them (WP-8). Faces use config.js colour ids.
 */
export const PLAN_LOOKS = Object.freeze([
 {
  "id": "orbit",
  "pieces": [
   {
    "kind": "bodice",
    "cut": {
     "body": {
      "length": "crop",
      "fit": "bodycon",
      "lines": "princess"
     },
     "neck": {
      "style": "funnel",
      "heightCm": 6
     },
     "hem": {
      "shape": "point",
      "dropCm": 6
     },
     "shoulder": {
      "style": "none",
      "armlets": true
     }
    },
    "faces": {
     "side1": {
      "print": "chrome",
      "colour": "silver"
     },
     "side2": {
      "colour": "oxblood"
     }
    }
   },
   {
    "kind": "sleeve",
    "cut": {
     "sleeve": {
      "length": "wrist",
      "profile": "bell",
      "folds": "flared"
     }
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "lilac"
     },
     "side2": {
      "colour": "ice"
     }
    }
   },
   {
    "kind": "skirt-base",
    "cut": {},
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "ember"
     },
     "side2": {
      "colour": "graphite"
     }
    }
   },
   {
    "kind": "skirt-length",
    "cut": {
     "skirt": {
      "length": "knee",
      "silhouette": "pencil",
      "taper": 0.82
     },
     "slits": [
      {
       "at": "cb",
       "heightCm": 18
      }
     ]
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "ember"
     },
     "side2": {
      "colour": "graphite"
     }
    }
   }
  ]
 },
 {
  "id": "comet",
  "pieces": [
   {
    "kind": "bodice",
    "cut": {
     "body": {
      "length": "waist",
      "fit": "relaxed"
     },
     "neck": {
      "style": "plunge",
      "depthCm": 22
     },
     "hem": {
      "shape": "high-low",
      "backCm": 58
     }
    },
    "drape": "fluid",
    "faces": {
     "side1": {
      "print": "flow",
      "colour": "ice"
     },
     "side2": {
      "colour": "graphite"
     }
    }
   },
   {
    "kind": "sleeve",
    "cut": {
     "sleeve": {
      "length": "wrist",
      "profile": "straight",
      "folds": "smooth"
     }
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "ice"
     },
     "side2": {
      "colour": "graphite"
     }
    }
   },
   {
    "kind": "shorts-base",
    "cut": {},
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "signal"
     },
     "side2": {
      "colour": "black"
     }
    }
   }
  ],
  "lookbook": {
   "detail": "back",
   "movement": "auto"
  }
 },
 {
  "id": "pleat-static",
  "pieces": [
   {
    "kind": "bodice",
    "cut": {
     "body": {
      "length": "crop",
      "fit": "bodycon"
     },
     "neck": {
      "style": "strapless"
     },
     "hem": {
      "shape": "point",
      "dropCm": 6
     },
     "shoulder": {
      "armlets": true
     }
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "ember"
     },
     "side2": {
      "colour": "black"
     }
    }
   },
   {
    "kind": "sleeve",
    "cut": {
     "sleeve": {
      "length": "hand",
      "profile": "gauntlet"
     }
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "graphite"
     },
     "side2": {
      "colour": "black"
     }
    }
   },
   {
    "kind": "skirt-base",
    "cut": {
     "pleats": {
      "style": "box",
      "count": 16,
      "depthCm": 1.4,
      "stitchedCm": 8
     },
     "slits": [
      {
       "at": "left",
       "heightCm": 12
      }
     ]
    },
    "faces": {
     "side1": {
      "print": "holo",
      "colour": "pearl"
     },
     "side2": {
      "colour": "lilac"
     }
    }
   }
  ],
  "lookbook": {
   "detail": "auto",
   "movement": "walk"
  }
 },
 {
  "id": "meridian",
  "pieces": [
   {
    "kind": "bodice",
    "cut": {
     "body": {
      "length": "hip",
      "fit": "bodycon"
     },
     "neck": {
      "style": "stand",
      "heightCm": 5
     },
     "shoulder": {
      "style": "none"
     }
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "oxblood"
     },
     "side2": {
      "colour": "black"
     }
    }
   },
   {
    "kind": "skirt-base",
    "cut": {},
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "oxblood"
     },
     "side2": {
      "colour": "black"
     }
    }
   },
   {
    "kind": "skirt-length",
    "cut": {
     "skirt": {
      "length": "floor",
      "silhouette": "pencil"
     },
     "slits": [
      {
       "at": "left-front",
       "heightCm": 40
      }
     ]
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "oxblood"
     },
     "side2": {
      "colour": "black"
     }
    }
   }
  ]
 },
 {
  "id": "half-moon",
  "pieces": [
   {
    "kind": "bodice",
    "cut": {
     "body": {
      "length": "crop",
      "fit": "fitted"
     },
     "asym": {
      "side": "right",
      "strapless": true
     }
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "lilac"
     },
     "side2": {
      "colour": "ice"
     }
    }
   },
   {
    "kind": "sleeve",
    "cut": {
     "sleeve": {
      "length": "wrist",
      "profile": "bell",
      "folds": "flared",
      "sides": "left"
     }
    },
    "faces": {
     "side1": {
      "print": "holo",
      "colour": "pearl"
     },
     "side2": {
      "colour": "lilac"
     }
    }
   },
   {
    "kind": "shorts-base",
    "cut": {},
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "ice"
     },
     "side2": {
      "colour": "lilac"
     }
    }
   },
   {
    "kind": "trouser-leg",
    "cut": {
     "leg": {
      "length": "floor",
      "silhouette": "column",
      "crease": true,
      "hemSplit": 6
     }
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "ice"
     },
     "side2": {
      "colour": "lilac"
     }
    }
   }
  ]
 },
 {
  "id": "fault-line",
  "pieces": [
   {
    "kind": "bodice",
    "cut": {
     "body": {
      "length": "crop",
      "fit": "bodycon"
     },
     "neck": {
      "style": "high"
     },
     "cutouts": [
      {
       "at": "slash",
       "sizeCm": 12
      }
     ]
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "black"
     },
     "side2": {
      "colour": "graphite"
     }
    }
   },
   {
    "kind": "sleeve",
    "cut": {
     "sleeve": {
      "length": "hand",
      "profile": "gauntlet"
     }
    },
    "faces": {
     "side1": {
      "print": "chrome",
      "colour": "silver"
     },
     "side2": {
      "colour": "black"
     }
    }
   },
   {
    "kind": "skirt-base",
    "cut": {},
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "signal"
     },
     "side2": {
      "colour": "pearl"
     }
    }
   },
   {
    "kind": "skirt-length",
    "cut": {
     "skirt": {
      "length": "midi",
      "silhouette": "straight"
     },
     "wrap": {
      "overlapCm": 20,
      "side": "right"
     },
     "asym": {
      "side": "left",
      "hemCm": 26
     },
     "slits": [
      {
       "at": "left-front",
       "heightCm": 55
      }
     ]
    },
    "faces": {
     "side1": {
      "print": "plain",
      "colour": "signal"
     },
     "side2": {
      "colour": "pearl"
     }
    }
   }
  ]
 }
]);

/**
 * The six pre-capsule example looks (studio/js/config.js PRESETS before BUILD-CAPSULE C3A), kept as
 * planner fixtures: their high-low back, godet flare, armlet sleeve, wrap and deep back are the cases
 * lookbook-plan.js's general rules were written for. The site's own looks are now the capsule's.
 */
export const RULE_LOOKS = Object.freeze([
  {"id": "orbit", "pieces": [{"kind": "bodice", "cut": {"body": {"length": "crop", "fit": "bodycon", "lines": "princess"}, "neck": {"style": "funnel", "heightCm": 6}, "hem": {"shape": "point", "dropCm": 6}, "shoulder": {"style": "none", "armlets": true}}, "faces": {"side1": {"print": "chrome", "colour": "silver"}, "side2": {"colour": "oxblood"}}, "drape": "crisp"}, {"kind": "sleeve", "cut": {"sleeve": {"length": "three-quarter", "profile": "gauntlet"}}, "faces": {"side1": {"print": "plain", "colour": "graphite"}, "side2": {"colour": "black"}}, "drape": "medium"}, {"kind": "skirt-base", "cut": {}, "faces": {"side1": {"print": "plain", "colour": "black"}, "side2": {"colour": "graphite"}}, "drape": "crisp"}, {"kind": "skirt-length", "cut": {"skirt": {"length": "floor", "silhouette": "pencil"}, "asym": {"side": "left", "hemCm": 20}, "slits": [{"at": "cf", "heightCm": 55}]}, "faces": {"side1": {"print": "plain", "colour": "black"}, "side2": {"colour": "graphite"}}, "drape": "crisp"}], "lookbook": {"detail": "sleeve", "movement": "walk"}},
  {"id": "comet", "pieces": [{"kind": "bodice", "cut": {"body": {"length": "underbust", "fit": "bodycon"}, "neck": {"style": "funnel", "heightCm": 6}, "shoulder": {"style": "none", "armlets": true}, "hem": {"shape": "high-low", "backCm": 60}}, "faces": {"side1": {"print": "plain", "colour": "black"}, "side2": {"colour": "pearl"}}, "drape": "crisp"}, {"kind": "sleeve", "cut": {"sleeve": {"length": "hand", "profile": "gauntlet"}}, "faces": {"side1": {"print": "plain", "colour": "black"}, "side2": {"colour": "graphite"}}, "drape": "medium"}, {"kind": "shorts-base", "cut": {}, "faces": {"side1": {"print": "plain", "colour": "graphite"}, "side2": {"colour": "black"}}, "drape": "medium"}, {"kind": "trouser-leg", "cut": {"leg": {"length": "floor", "silhouette": "column", "shape": {"knee": 0.8, "hem": 0.78}, "crease": true}}, "faces": {"side1": {"print": "plain", "colour": "graphite"}, "side2": {"colour": "black"}}, "drape": "medium"}], "lookbook": {"detail": "back", "movement": "turn"}},
  {"id": "pleat-static", "pieces": [{"kind": "bodice", "cut": {"body": {"length": "hip", "fit": "bodycon"}, "neck": {"style": "square"}, "shoulder": {"style": "none", "armlets": true}}, "faces": {"side1": {"print": "plain", "colour": "ice"}, "side2": {"colour": "graphite"}}, "drape": "medium"}, {"kind": "sleeve", "cut": {"sleeve": {"length": "hand", "profile": "gauntlet"}}, "faces": {"side1": {"print": "plain", "colour": "graphite"}, "side2": {"colour": "black"}}, "drape": "medium"}, {"kind": "skirt-base", "cut": {"pleats": {"style": "box", "count": 16, "depthCm": 1.4, "stitchedCm": 6}}, "faces": {"side1": {"print": "holo", "colour": "pearl"}, "side2": {"colour": "lilac"}}, "drape": "crisp"}], "lookbook": {"detail": "pleats", "movement": "walk"}},
  {"id": "meridian", "pieces": [{"kind": "bodice", "cut": {"body": {"length": "mini", "fit": "bodycon"}, "neck": {"style": "high", "backDepthCm": 20}, "shoulder": {"style": "none"}}, "faces": {"side1": {"print": "plain", "colour": "oxblood"}, "side2": {"colour": "black"}}, "drape": "medium"}, {"kind": "skirt-base", "cut": {}, "faces": {"side1": {"print": "plain", "colour": "oxblood"}, "side2": {"colour": "black"}}, "drape": "medium"}, {"kind": "skirt-length", "cut": {"skirt": {"length": "floor", "silhouette": "pencil"}, "slits": [{"at": "left-front", "heightCm": 40}]}, "faces": {"side1": {"print": "plain", "colour": "oxblood"}, "side2": {"colour": "black"}}, "drape": "medium"}], "lookbook": {"detail": "back", "movement": "walk"}},
  {"id": "half-moon", "pieces": [{"kind": "bodice", "cut": {"body": {"length": "waist", "fit": "bodycon"}, "asym": {"side": "right", "strapless": true}, "cutouts": [{"at": "underbust", "sizeCm": 6}]}, "faces": {"side1": {"print": "plain", "colour": "black"}, "side2": {"colour": "graphite"}}, "drape": "crisp"}, {"kind": "skirt-base", "cut": {}, "faces": {"side1": {"print": "plain", "colour": "signal"}, "side2": {"colour": "black"}}, "drape": "medium"}, {"kind": "skirt-length", "cut": {"skirt": {"length": "maxi", "silhouette": "godet", "godets": {"count": 6, "widthCm": 30, "depthCm": 40}}}, "faces": {"side1": {"print": "plain", "colour": "signal"}, "side2": {"colour": "black"}}, "drape": "fluid"}], "lookbook": {"detail": "hem", "movement": "walk"}},
  {"id": "fault-line", "pieces": [{"kind": "bodice", "cut": {"body": {"length": "waist", "fit": "bodycon"}, "neck": {"style": "high"}, "shoulder": {"style": "set"}, "cutouts": [{"at": "slash", "sizeCm": 12}]}, "faces": {"side1": {"print": "plain", "colour": "black"}, "side2": {"colour": "graphite"}}, "drape": "medium"}, {"kind": "sleeve", "cut": {"sleeve": {"length": "hand", "profile": "gauntlet"}}, "faces": {"side1": {"print": "chrome", "colour": "silver"}, "side2": {"colour": "black"}}, "drape": "medium"}, {"kind": "skirt-base", "cut": {}, "faces": {"side1": {"print": "plain", "colour": "signal"}, "side2": {"colour": "pearl"}}, "drape": "medium"}, {"kind": "skirt-length", "cut": {"skirt": {"length": "midi", "silhouette": "straight"}, "wrap": {"overlapCm": 20, "side": "right"}, "asym": {"side": "left", "hemCm": 26}, "slits": [{"at": "left-front", "heightCm": 55}]}, "faces": {"side1": {"print": "plain", "colour": "signal"}, "side2": {"colour": "pearl"}}, "drape": "fluid"}], "lookbook": {"detail": "wrap", "movement": "walk"}}
]);

/** Example looks: config.js PRESETS that carry cuts (WP-8) when there are any, else PLAN_LOOKS. */
export async function exampleLooks() {
  try {
    const { PRESETS } = await import('../../js/config.js');
    const designed = PRESETS.filter((p) => !p.legacy && Array.isArray(p.modules) && p.modules.some((m) => m && m.cut));
    if (designed.length) return designed.map((p) => ({ id: p.id, pieces: p.modules, lookbook: p.lookbook }));
  } catch { /* config not loadable here */ }
  return PLAN_LOOKS;
}
