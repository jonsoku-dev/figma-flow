/* native appearance: begin webTabTargets */
const WEB_TAB_TARGETS = {
  "elementKinds": [
    "frame"
  ],
  "componentKeys": [
    "control-button"
  ]
};
/* native appearance: end webTabTargets */
const WEB_DESIGN_KEY = 'figma-flow-web-design-id';
const WEB_DESIGN_HASH = 'figma-flow-web-design-sha256';
const WEB_SCENE_HASH = 'figma-flow-web-scene-fingerprint';
const WEB_COMPONENT_MAIN = 'figma-flow-web-component-main-id';
const WEB_IMAGE_COMPONENT_KEY = 'figma-flow-web-image-component-key';
const WEB_ELEMENT_ID = 'figma-flow-web-element-id';
const WEB_TEXT_STYLE = 'figma-flow-web-text-style-v1';
const WEB_SCENE_VERSION = 'figma-flow-web-scene-version';
const WEB_AVAILABLE_FONT_CACHE = new WeakMap();
const webClone = value => JSON.parse(JSON.stringify(value));

function webColor(value) {
  const hex = value.slice(1);
  const alpha = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
  return {
    color: {
      r: parseInt(hex.slice(0, 2), 16) / 255,
      g: parseInt(hex.slice(2, 4), 16) / 255,
      b: parseInt(hex.slice(4, 6), 16) / 255,
    },
    opacity: alpha,
  };
}

function webSolid(value) {
  const parsed = webColor(value);
  return { type: 'SOLID', color: parsed.color, opacity: parsed.opacity };
}

function webTextGradientPaint(gradient) {
  const angle = (gradient.angle - 90) * Math.PI / 180;
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  return { type: 'GRADIENT_LINEAR',
    gradientTransform: [[cosine, sine, 0.5 - (cosine + sine) / 2],
      [-sine, cosine, 0.5 + (sine - cosine) / 2]],
    gradientStops: gradient.stops.map(stop => {
      const value = webColor(stop.color);
      return { position: stop.position, color: { ...value.color, a: value.opacity } };
    }) };
}

function webDecodeBase64(value) {
  if (typeof value !== 'string' || value.length % 4 !== 0 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw Error('Embedded image data is not valid base64');
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const output = new Uint8Array(Math.floor(value.length * 3 / 4) - (value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0));
  let bits = 0;
  let buffer = 0;
  let offset = 0;
  for (const character of value.replace(/=+$/, '')) {
    buffer = (buffer << 6) | alphabet.indexOf(character);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output[offset++] = (buffer >> bits) & 0xff;
    }
  }
  return output;
}

function webValidateSvgReferences(svg) {
  const clipRefs = [...svg.matchAll(/\bclip-path="url\(#([A-Za-z_][A-Za-z0-9_.-]{0,79})\)"/g)].map(match => match[1]);
  const gradientRefs = [...svg.matchAll(/\b(?:fill|stroke)="url\(#([A-Za-z_][A-Za-z0-9_.-]{0,79})\)"/g)].map(match => match[1]);
  const withoutLocalRefs = svg.replace(/\bclip-path="url\(#[A-Za-z_][A-Za-z0-9_.-]{0,79}\)"/g, '')
    .replace(/\b(?:fill|stroke)="url\(#[A-Za-z_][A-Za-z0-9_.-]{0,79}\)"/g, '');
  if (/url\s*\(/i.test(withoutLocalRefs)) throw Error('Unsafe external SVG paint reference');
  const clipIds = [...svg.matchAll(/<clipPath\b[^>]*\bid="([A-Za-z_][A-Za-z0-9_.-]{0,79})"/g)].map(match => match[1]);
  const gradientIds = [...svg.matchAll(/<(?:linearGradient|radialGradient)\b[^>]*\bid="([A-Za-z_][A-Za-z0-9_.-]{0,79})"/g)].map(match => match[1]);
  const allIds = [...clipIds, ...gradientIds];
  if (new Set(allIds).size !== allIds.length || clipRefs.some(id => !clipIds.includes(id))
      || gradientRefs.some(id => !gradientIds.includes(id))) throw Error('Unresolved or duplicate SVG local reference');
}

function webValidate(plan) {
  const design = plan.web_design;
  if (design?.schema !== 'figma-flow-web-design-v1' || !Array.isArray(design.screens) || !design.screens.length) {
    throw Error('Pinned web screen graph required');
  }
  for (const screen of design.screens) {
    if (typeof screen.id !== 'string' || !screen.id.startsWith('WEB-') || !screen.layout || !Array.isArray(screen.elements)
        || !Number.isFinite(screen.layout.width) || !Number.isFinite(screen.layout.height)
        || screen.layout.width <= 0 || screen.layout.height <= 0 || screen.layout.width > 32768 || screen.layout.height > 32768) {
      throw Error('Invalid screen node');
    }
    for (const element of screen.elements) {
      const box = element.box;
      if (!['frame', 'text', 'component', 'image', 'video', 'vector', 'annotation'].includes(element.kind)
          || !box || !['x', 'y', 'width', 'height'].every(key => Number.isFinite(box[key]))
          || Math.abs(box.x) > 100000 || Math.abs(box.y) > 100000 || box.width < 0 || box.height < 0
          || box.width > 32768 || box.height > 32768) {
        throw Error('Invalid screen element');
      }
      if (element.kind === 'image' && !['cover', 'contain'].includes(element.objectFit || 'cover')) throw Error('Unsupported image object fit');
      const paint = element.paint || {};
      if (paint.borderRadius > 1_000_000_000 || paint.borderWidth > 128 || paint.opacity > 1) throw Error('Paint exceeds native frame limits');
      if (paint.borderSides !== undefined && (!paint.borderSides || Object.keys(paint.borderSides).sort().join(',') !== 'bottom,left,right,top'
        || Object.values(paint.borderSides).some(value => !Number.isFinite(value) || value < 0 || value > 128)
        || !Object.values(paint.borderSides).some(value => value > 0)
        || paint.borderWidth !== undefined || !/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(paint.borderColor || ''))) throw Error('Invalid directional borders');
      if (paint.borderSideColors !== undefined && (!paint.borderSides || !paint.borderSideColors
        || Object.keys(paint.borderSideColors).sort().join(',') !== 'bottom,left,right,top'
        || Object.entries(paint.borderSideColors).some(([side, value]) => (value === null) !== (paint.borderSides[side] === 0)
          || (value !== null && !/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value))))) throw Error('Invalid directional border colors');
      if (paint.effects !== undefined && (!Array.isArray(paint.effects) || paint.effects.length > 8 || paint.effects.some(effect =>
        !effect || !['DROP_SHADOW', 'INNER_SHADOW', 'LAYER_BLUR'].includes(effect.type)
        || (effect.type === 'LAYER_BLUR' ? Object.keys(effect).sort().join(',') !== 'radius,type' || !Number.isFinite(effect.radius) || effect.radius < 0 || effect.radius > 100
          : Object.keys(effect).sort().join(',') !== 'blur,color,spread,type,x,y'
            || !['x', 'y', 'blur', 'spread'].every(key => Number.isFinite(effect[key]) && Math.abs(effect[key]) <= 1000)
            || effect.blur < 0 || !/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(effect.color))))) throw Error('Invalid native effects');
      if (paint.alphaMask !== undefined && (!paint.alphaMask || Object.keys(paint.alphaMask).sort().join(',') !== 'angle,stops'
        || ![90, 180].includes(paint.alphaMask.angle) || !Array.isArray(paint.alphaMask.stops)
        || paint.alphaMask.stops.length < 2 || paint.alphaMask.stops.length > 16
        || paint.alphaMask.stops.some((stop, index, stops) => !stop || Object.keys(stop).sort().join(',') !== 'color,position'
          || !Number.isFinite(stop.position) || stop.position < 0 || stop.position > 1
          || (index > 0 && stop.position < stops[index - 1].position)
          || !/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(stop.color)))) throw Error('Invalid linear alpha mask');
      if (paint.alphaMasks !== undefined && (paint.alphaMask !== undefined || paint.alphaMaskComposite !== 'intersect'
        || !Array.isArray(paint.alphaMasks) || paint.alphaMasks.length < 1 || paint.alphaMasks.length > 8
        || paint.alphaMasks.some(mask => {
          if (!mask || !['linear', 'radial'].includes(mask.kind) || !Array.isArray(mask.stops)
              || mask.stops.length < 2 || mask.stops.length > 16) return true;
          const keys = mask.kind === 'linear' ? 'angle,kind,stops' : 'centerX,centerY,kind,stops';
          if (Object.keys(mask).sort().join(',') !== keys
              || (mask.kind === 'linear' && ![90, 180].includes(mask.angle))
              || (mask.kind === 'radial' && !['centerX', 'centerY'].every(key => Number.isFinite(mask[key]) && mask[key] >= 0 && mask[key] <= 1))) return true;
          return mask.stops.some((stop, index, stops) => !stop || Object.keys(stop).sort().join(',') !== 'color,position'
            || !Number.isFinite(stop.position) || stop.position < 0 || stop.position > 1
            || (index > 0 && stop.position < stops[index - 1].position)
            || !/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(stop.color));
        }))) throw Error('Invalid intersecting CSS alpha masks');
      if (paint.alphaMaskComposite !== undefined && paint.alphaMasks === undefined) throw Error('CSS mask composite requires explicit mask layers');
      if (element.kind === 'image' && (!element.asset || !/^[a-f0-9]{64}$/.test(element.asset.sha256)
          || !['image/png', 'image/jpeg', 'image/webp'].includes(element.asset.mimeType))) throw Error('Image needs a pinned raster hash and supported MIME type');
      if (element.kind === 'video' && (!element.asset || !/^[a-f0-9]{64}$/.test(element.asset.sha256)
          || !['video/mp4', 'video/webm'].includes(element.asset.mimeType)
          || !element.fallbackAsset || !/^[a-f0-9]{64}$/.test(element.fallbackAsset.sha256)
          || !['image/png', 'image/jpeg', 'image/webp'].includes(element.fallbackAsset.mimeType))) throw Error('Video needs pinned MP4/WebM bytes and a supported raster fallback');
      if (element.kind === 'component' && (typeof element.componentKey !== 'string' || !element.componentKey || element.componentKey.length > 160)) {
        throw Error('Component needs a bounded stable componentKey');
      }
      if (element.componentKey !== undefined && element.kind !== 'component' &&
          (element.kind !== 'image' || typeof element.componentKey !== 'string'
            || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}$/.test(element.componentKey))) {
        throw Error('Shared image needs a bounded stable componentKey');
      }
      if (element.kind === 'vector' && (!element.svg || element.svg.length > 200000 || /<!|<\?|javascript:/i.test(element.svg))) {
        throw Error('Unsafe SVG vector');
      }
      if (element.kind === 'vector') webValidateSvgReferences(element.svg);
      if (element.kind === 'text' && typeof element.text?.characters !== 'string') throw Error('Text element needs observed characters');
      const text = element.text || {};
      if (text.letterSpacing !== undefined && !Number.isFinite(text.letterSpacing)) throw Error('Text letter spacing must be finite pixels');
      if (text.paintApproximation !== undefined && (text.paintApproximation !== 'first-gradient-stop'
          || !/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(text.color || ''))) throw Error('Text gradient approximation needs a visible literal color');
      if (text.linearGradient !== undefined) {
        const gradient = text.linearGradient;
        if (text.color !== undefined || text.paintApproximation !== undefined || !gradient || !Number.isFinite(gradient.angle)
            || !Array.isArray(gradient.stops) || gradient.stops.length < 2 || gradient.stops.length > 16
            || gradient.stops.some((stop, index, stops) => !Number.isFinite(stop.position) || stop.position < 0 || stop.position > 1
              || (index > 0 && stop.position < stops[index - 1].position)
              || !/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(stop.color))) throw Error('Invalid captured text gradient');
      }
    }
  }
  webValidateImageComponentFamilies(design);
  if ([design.carousel, design.tabs, design.disclosure].filter(value => value !== undefined).length > 1) throw Error('One observed interaction per web design plan');
  if (design.carousel !== undefined) webCarouselValidate(design);
  if (design.tabs !== undefined) webTabsValidate(design);
  if (design.disclosure !== undefined) webDisclosureValidate(design);
  if (design.preview_width !== undefined && (!Number.isInteger(design.preview_width) || design.preview_width < 360 || design.preview_width > 480)) {
    throw Error('Preview width must be between 360 and 480 pixels');
  }
  if (!design.assets || typeof design.assets !== 'object' || Array.isArray(design.assets)) throw Error('Embedded image asset map required');
  const assetHashes = new Set(Object.keys(design.assets));
  for (const screen of design.screens) for (const element of screen.elements) {
    if (element.kind === 'image' && (!assetHashes.has(element.asset.sha256) || typeof design.assets[element.asset.sha256] !== 'string')) {
      throw Error(`Image ${element.id} has no embedded content for its pinned hash`);
    }
    if (element.kind === 'video' && [element.asset.sha256, element.fallbackAsset.sha256].some(hash =>
      !assetHashes.has(hash) || typeof design.assets[hash] !== 'string')) throw Error(`Video ${element.id} has no embedded source or fallback content`);
  }
}

function webValidateImageComponentFamilies(design) {
  const families = new Map();
  for (const screen of design.screens) {
    const byId = new Map(screen.elements.map(element => [element.id, element]));
    for (const element of screen.elements) {
      if (element.kind !== 'image' || element.componentKey === undefined) continue;
      const ancestors = (element.path || []).map(id => {
        const parent = byId.get(id);
        return [parent.box, parent.clipsContent === true, parent.paint || {}];
      });
      const signature = JSON.stringify([element.asset.sha256, element.asset.mimeType, element.objectFit || 'cover',
        element.box.width, element.box.height, element.paint || {}, ancestors]);
      const rows = families.get(element.componentKey) || [];
      rows.push({screenId: screen.id, signature});
      families.set(element.componentKey, rows);
    }
  }
  for (const [key, rows] of families) {
    if (rows.length < 2 || new Set(rows.map(row => row.screenId)).size !== rows.length
        || new Set(rows.map(row => row.signature)).size !== 1) throw Error(`Incompatible shared image family ${key}`);
  }
}

function webCarouselValidate(design) {
  const carousel = design.carousel;
  const fail = () => { throw Error('Invalid graph carousel contract'); };
  if (!carousel || typeof carousel.frameKey !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/.test(carousel.frameKey)
      || !Array.isArray(carousel.states) || carousel.states.length < 2 || carousel.states.length > 16
      || typeof carousel.initialState !== 'string' || (!carousel.wrap || typeof carousel.wrap.manual !== 'boolean' || typeof carousel.wrap.autoplay !== 'boolean')
      || !carousel.autoplay || typeof carousel.autoplay.enabled !== 'boolean'
      || !Number.isInteger(carousel.autoplay.intervalMs) || carousel.autoplay.intervalMs < 1000 || carousel.autoplay.intervalMs > 60000
      || !Array.isArray(carousel.transitions)) fail();
  const screens = new Set(design.screens.map(screen => screen.id));
  const states = new Map(), stateScreens = new Set();
  for (const [index, state] of carousel.states.entries()) {
    if (!state || typeof state.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/.test(state.id)
        || !screens.has(state.screenId) || state.index !== index || states.has(state.id) || stateScreens.has(state.screenId)
        || !state.railBounds || !['x','y','width','height'].every(key => Number.isFinite(state.railBounds[key]))
        || state.railBounds.x < 0 || state.railBounds.y < 0 || state.railBounds.width <= 0 || state.railBounds.height <= 0) fail();
    const screen = design.screens.find(item => item.id === state.screenId);
    if (state.railBounds.x + state.railBounds.width > screen.layout.width
        || state.railBounds.y + state.railBounds.height > screen.layout.height) fail();
    states.set(state.id, state);
    stateScreens.add(state.screenId);
  }
  if (!states.has(carousel.initialState)) fail();
  const ids = new Set(), edges = new Set();
  for (const edge of carousel.transitions) {
    if (!edge || typeof edge.id !== 'string' || ids.has(edge.id) || !states.has(edge.from) || !states.has(edge.to)
        || !['next', 'previous', 'swipe_left', 'swipe_right', 'autoplay'].includes(edge.trigger)) fail();
    ids.add(edge.id);
    const key = `${edge.from}/${edge.trigger}`;
    if (edges.has(key)) fail();
    edges.add(key);
  }
  const wrap = carousel.wrap;
  for (const state of states.values()) {
    const i = state.index, next = carousel.states[(i + 1) % carousel.states.length], previous = carousel.states[(i + carousel.states.length - 1) % carousel.states.length];
    const expected = [
      ...(carousel.controls?.nextElementId ? [['next', wrap.manual || i < carousel.states.length - 1 ? next : state]] : []),
      ['swipe_left', wrap.manual || i < carousel.states.length - 1 ? next : state],
      ...(carousel.controls?.previousElementId ? [['previous', wrap.manual || i > 0 ? previous : state]] : []),
      ['swipe_right', wrap.manual || i > 0 ? previous : state],
    ];
    if ((!carousel.controls?.nextElementId && edges.has(`${state.id}/next`))
        || (!carousel.controls?.previousElementId && edges.has(`${state.id}/previous`))) fail();
    for (const [trigger, target] of expected) if (!edges.has(`${state.id}/${trigger}`)
        || !carousel.transitions.some(edge => edge.from === state.id && edge.trigger === trigger && edge.to === target.id)) fail();
    if (carousel.autoplay.enabled && (!edges.has(`${state.id}/autoplay`)
        || !carousel.transitions.some(edge => edge.from === state.id && edge.trigger === 'autoplay'
          && edge.to === (wrap.autoplay || i < carousel.states.length - 1 ? next.id : state.id)))) fail();
  }
  if (carousel.controls !== undefined && (!carousel.controls || Object.keys(carousel.controls).some(key =>
    !['nextElementId', 'previousElementId'].includes(key)) || Object.values(carousel.controls).some(value => typeof value !== 'string'))) fail();
  if (carousel.controls?.nextElementId && carousel.controls.nextElementId === carousel.controls.previousElementId) fail();
  for (const elementId of Object.values(carousel.controls || {})) {
    if (carousel.states.some(state => !design.screens.find(screen => screen.id === state.screenId).elements.some(element => element.id === elementId))) fail();
  }
}

function webTabsValidate(design) {
  const tabs = design.tabs;
  const fail = () => { throw Error('Invalid graph tabs contract'); };
  const key = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/;
  if (!tabs || !key.test(tabs.frameKey || '') || !Array.isArray(tabs.states) || tabs.states.length < 2 || tabs.states.length > 16
      || !Array.isArray(tabs.transitions) || !tabs.transitions.length || tabs.transitions.length > 80) fail();
  const screens = new Map(design.screens.map(screen => [screen.id, screen]));
  const states = new Map();
  for (const [index, state] of tabs.states.entries()) {
    if (!state || !key.test(state.id || '') || state.index !== index || states.has(state.id) || !screens.has(state.screenId)
        || [...states.values()].some(other => other.screenId === state.screenId)) fail();
    states.set(state.id, state);
  }
  if (!states.has(tabs.initialState)) fail();
  const ids = new Set(), controls = new Set();
  for (const edge of tabs.transitions) {
    if (!edge || !key.test(edge.id || '') || ids.has(edge.id) || !states.has(edge.from) || !states.has(edge.to) || edge.from === edge.to
        || edge.trigger !== 'click' || edge.observed !== true || controls.has(edge.from + '/' + edge.controlElementId)
        || !screens.get(states.get(edge.from).screenId).elements.some(element => element.id === edge.controlElementId
          && (WEB_TAB_TARGETS.elementKinds.includes(element.kind) || (element.kind === 'component' && WEB_TAB_TARGETS.componentKeys.includes(element.componentKey)))
          && element.box.x >= 0 && element.box.y >= 0 && element.box.width > 0 && element.box.height > 0
          && element.box.x + element.box.width <= screens.get(states.get(edge.from).screenId).layout.width + 1
          && element.box.y + element.box.height <= screens.get(states.get(edge.from).screenId).layout.height + 1)) fail();
    ids.add(edge.id);
    controls.add(edge.from + '/' + edge.controlElementId);
  }
}

function webDisclosureValidate(design) {
  const disclosure = design.disclosure;
  const fail = () => { throw Error('Invalid graph disclosure contract'); };
  const key = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/;
  const validKey = value => typeof value === 'string' && key.test(value);
  if (!disclosure || typeof disclosure !== 'object' || Array.isArray(disclosure)) fail();
  const {items} = disclosure;
  if (!validKey(disclosure.frameKey) || disclosure.mode !== 'single-collapsible'
      || !Array.isArray(items) || items.length < 2 || items.length > 16
      || items.some(item => typeof item !== 'string' || !item.trim().length || item.length > 160)
      || !Array.isArray(disclosure.states) || disclosure.states.length < 2 || disclosure.states.length > 16
      || !Array.isArray(disclosure.transitions) || !disclosure.transitions.length || disclosure.transitions.length > 80) fail();
  const itemsSet = new Set(items);
  if (itemsSet.size !== items.length) fail();
  const screens = new Map(design.screens.map(screen => [screen.id, screen]));
  const states = new Map(), stateScreens = new Set(), expandedItems = new Set();
  for (const [index, state] of disclosure.states.entries()) {
    if (!state || typeof state !== 'object' || !validKey(state.id) || state.index !== index || states.has(state.id)
        || typeof state.screenId !== 'string' || !screens.has(state.screenId) || stateScreens.has(state.screenId)
        || typeof state.label !== 'string' || !state.label.trim().length || state.label.length > 160
        || (state.expandedItem !== null && !itemsSet.has(state.expandedItem)) || expandedItems.has(state.expandedItem)) fail();
    if (state.expandedItem !== null) {
      if (state.label !== state.expandedItem || typeof state.answerSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(state.answerSha256)) fail();
    } else if (state.answerSha256 !== null) fail();
    states.set(state.id, state);
    stateScreens.add(state.screenId);
    expandedItems.add(state.expandedItem);
  }
  if (typeof disclosure.initialState !== 'string' || !states.has(disclosure.initialState)) fail();
  const ids = new Set(), controls = new Set(), itemClicks = new Set();
  const outgoing = new Map([...states.keys()].map(id => [id, []]));
  for (const edge of disclosure.transitions) {
    if (!edge || typeof edge !== 'object' || !validKey(edge.id) || ids.has(edge.id)
        || typeof edge.from !== 'string' || typeof edge.to !== 'string'
        || !states.has(edge.from) || !states.has(edge.to) || edge.from === edge.to
        || edge.trigger !== 'click' || edge.observed !== true || typeof edge.itemLabel !== 'string' || !itemsSet.has(edge.itemLabel)
        || typeof edge.controlElementId !== 'string') fail();
    const srcExp = states.get(edge.from).expandedItem, dstExp = states.get(edge.to).expandedItem;
    if (edge.action === 'open') {
      if (srcExp !== null || dstExp !== edge.itemLabel || edge.autoClosedItem !== null) fail();
    } else if (edge.action === 'close') {
      if (srcExp !== edge.itemLabel || dstExp !== null || edge.autoClosedItem !== null) fail();
    } else if (edge.action === 'switch') {
      if (srcExp === null || srcExp === edge.itemLabel || dstExp !== edge.itemLabel || edge.autoClosedItem !== srcExp) fail();
    } else fail();
    const controlKey = edge.from + '/' + edge.controlElementId, clickKey = edge.from + '\0' + edge.itemLabel;
    if (controls.has(controlKey) || itemClicks.has(clickKey)) fail();
    const sourceScreen = screens.get(states.get(edge.from).screenId), layout = sourceScreen.layout;
    if (!sourceScreen.elements.some(element => element.id === edge.controlElementId && element.kind === 'frame'
        && element.box.x >= 0 && element.box.y >= 0 && element.box.width > 0 && element.box.height > 0
        && element.box.x + element.box.width <= layout.width + 1 && element.box.y + element.box.height <= layout.height + 1)) fail();
    ids.add(edge.id);
    controls.add(controlKey);
    itemClicks.add(clickKey);
    outgoing.get(edge.from).push(edge.to);
  }
  const reached = new Set([disclosure.initialState]), queue = [disclosure.initialState];
  while (queue.length) {
    for (const next of outgoing.get(queue.pop())) if (!reached.has(next)) { reached.add(next); queue.push(next); }
  }
  if (reached.size !== states.size) fail();
}

function webNavigationReaction(destinationId, input, intervalMs) {
  const type = input === 'autoplay' ? 'AFTER_TIMEOUT' : input.startsWith('swipe_') ? 'ON_DRAG' : 'ON_CLICK';
  return { trigger: type === 'AFTER_TIMEOUT' ? {type, timeout: intervalMs / 1000} : {type},
    actions: [{type: 'NODE', destinationId, navigation: 'NAVIGATE',
      transition: type === 'ON_DRAG' ? {type: 'PUSH', direction: input === 'swipe_left' ? 'LEFT' : 'RIGHT',
        matchLayers: false, easing: {type: 'EASE_OUT'}, duration: 0.3} : null,
      resetScrollPosition: true}] };
}

// Persisted plugin-data key shared by carousel drag and tab click hotspots.
const WEB_HOTSPOT = 'figma-flow-carousel-hotspot';

function webCarouselRoutes(carousel, state, frames) {
  const rail = state.railBounds, half = Math.round(rail.width / 2);
  return carousel.transitions.filter(edge => edge.from === state.id).map(edge => {
    const dst = frames.get(edge.to);
    const reactions = edge.from !== edge.to && dst ? [webNavigationReaction(dst.id, edge.trigger, carousel.autoplay.intervalMs)] : [];
    if (edge.trigger === 'autoplay') return {kind:'timer', edge, reactions};
    if (edge.trigger === 'next' || edge.trigger === 'previous') {
      return {kind:'control', edge, reactions, elementId:carousel.controls[edge.trigger + 'ElementId']};
    }
    const left = edge.trigger === 'swipe_right', side = left ? 'left' : 'right';
    return {kind:'hotspot', edge, reactions, side, name:'Drag ' + side + ' · ' + state.id, key:carousel.frameKey + '/' + state.id + '/swipe-' + side,
      x:rail.x + (left ? 0 : half), y:rail.y, width:left ? half : rail.width - half, height:rail.height};
  });
}

// The browser swaps the panel without an animation, so each observed click navigates instantly. Figma timed out
// setting a reaction on a tab nested deep in a captured page, so the click lives on a top-level hotspot over its box.
function webTabsRoutes(tabs, state, frames, design) {
  const screen = design.screens.find(item => item.id === state.screenId);
  return tabs.transitions.filter(edge => edge.from === state.id).map(edge => {
    const dst = frames.get(edge.to), box = screen.elements.find(element => element.id === edge.controlElementId).box;
    const label = tabs.states.find(item => item.id === edge.to).label;
    return {kind:'hotspot', edge, name:'Click · ' + label, key:tabs.frameKey + '/' + state.id + '/' + edge.id,
      x:box.x, y:box.y, width:box.width, height:box.height, reactions:dst ? [webNavigationReaction(dst.id, 'click')] : []};
  });
}

function webDisclosureRoutes(disclosure, state, frames, design) {
  const screen = design.screens.find(item => item.id === state.screenId);
  return disclosure.transitions.filter(edge => edge.from === state.id).map(edge => {
    const dst = frames.get(edge.to), box = screen.elements.find(element => element.id === edge.controlElementId).box;
    const verb = edge.action === 'close' ? 'Close' : edge.action === 'switch' ? 'Switch' : 'Open';
    return {kind:'hotspot', edge, name:(verb + ' · ' + edge.itemLabel).slice(0, 100), key:disclosure.frameKey + '/' + state.id + '/' + edge.id,
      x:box.x, y:box.y, width:box.width, height:box.height, reactions:dst ? [webNavigationReaction(dst.id, 'click')] : []};
  });
}

// One observed state graph per plan. The plugin-data keys stay per kind so 0.33 carousel frames keep reading as current.
const WEB_INTERACTIONS = {
  carousel: {groupKey:'figmaFlowCarouselKey', stateKey:'figmaFlowCarouselState', flowName:'Carousel', routes:webCarouselRoutes},
  tabs: {groupKey:'figmaFlowTabsKey', stateKey:'figmaFlowTabsState', flowName:'Tabs', routes:webTabsRoutes},
  disclosure: {groupKey:'figmaFlowDisclosureKey', stateKey:'figmaFlowDisclosureState', flowName:'FAQ', routes:webDisclosureRoutes},
};

function webInteraction(design) {
  const kind = Object.keys(WEB_INTERACTIONS).find(name => design[name] !== undefined);
  return kind ? {kind, contract:design[kind], ...WEB_INTERACTIONS[kind]} : null;
}

function webInteractionFrames(page, design, contract) {
  const byKey = new Map(page.children.map(node => [node.getPluginData(WEB_DESIGN_KEY), node]));
  return new Map(contract.states.map(state => [state.id, byKey.get(design.graph_id + '/' + state.screenId)]));
}

// Compare the interaction fields we author. The editor also supplies legacy aliases and optional defaults.
function webReactionComparable(reactions) {
  return reactions.map(r => ({type:r.trigger?.type, timeout:r.trigger?.timeout ?? null,
    actions:(r.actions || []).map(a => ({type:a.type, navigation:a.navigation, destination:a.destinationId,
      reset:a.resetScrollPosition ?? true, transition:a.transition ? {type:a.transition.type,
        direction:a.transition.direction, easing:a.transition.easing?.type, duration:Math.round(a.transition.duration * 1000),
        matchLayers:a.transition.matchLayers ?? false} : null}))}));
}

function webInteractionTarget(frame, route) {
  if (route.kind === 'timer') return frame;
  const nodes = route.kind === 'control'
    ? frame.findAll(n => n.getPluginData(WEB_ELEMENT_ID) === route.elementId)
    : frame.children.filter(n => n.getPluginData(WEB_HOTSPOT) === route.key);
  return nodes.length === 1 ? nodes[0] : null;
}

function webInteractionRead(figma, plan) {
  const design = plan.web_design, interaction = webInteraction(design);
  if (!interaction) return null;
  const {contract, routes: routesFor} = interaction;
  const frames = webInteractionFrames(figma.currentPage, design, contract);
  const states = contract.states.map(state => {
    const frame = frames.get(state.id);
    const result = {state_id:state.id, screen_id:state.screenId, frame_id:frame?.id || null,
      title:state.label || design.screens.find(s => s.id === state.screenId).title, status:frame?'current':'missing',
      reactions:[], hotspots:[], controls:[]};
    if (!frame) return result;
    const routes = routesFor(contract, state, frames, design);
    if (frame.getPluginData(interaction.stateKey) !== state.id
        || frame.getPluginData(interaction.groupKey) !== contract.frameKey
        || frame.children.filter(n => n.getPluginData(WEB_HOTSPOT)).length !== routes.filter(r => r.kind==='hotspot').length
        || (!routes.some(r=>r.kind==='timer') && frame.reactions?.length)) result.status='changed';
    for (const route of routes) {
      const node = webInteractionTarget(frame, route);
      const actual = node?.reactions || [];
      const entry = {edge_id:route.edge.id, node_id:node?.id || null, input:route.edge.trigger,
        trigger:actual[0]?.trigger?.type || null, timeout:actual[0]?.trigger?.timeout ?? null,
        destination_id:actual[0]?.actions?.[0]?.destinationId || null, transition:actual[0]?.actions?.[0]?.transition || null,
        boundary:route.edge.from === route.edge.to, status:'current'};
      if (!node || JSON.stringify(webReactionComparable(actual)) !== JSON.stringify(webReactionComparable(route.reactions))) entry.status='changed';
      if (route.kind === 'hotspot') {
        Object.assign(entry, {...(route.side ? {side:route.side} : {}),x:node?.x,y:node?.y,width:node?.width,height:node?.height});
        if (!node || node.type!=='FRAME' || node.visible===false || node.opacity!==0 || node.children.length
            || ['x','y','width','height'].some(k => Math.abs(entry[k]-route[k])>.01)) entry.status='changed';
        result.hotspots.push(entry);
      } else if (route.kind === 'control') {
        result.controls.push({...entry, element_id:route.elementId});
      } else result.reactions.push(entry);
      if (entry.status!=='current') result.status='changed';
    }
    return result;
  });
  const initial = frames.get(contract.initialState);
  const start = (figma.currentPage.flowStartingPoints || []).find(point => point.nodeId===initial?.id);
  return {frame_key:contract.frameKey,status:states.every(s=>s.status==='current')&&start?'current':states.some(s=>s.status==='missing')?'missing':'changed',
    initial_state:contract.initialState,flow_start_node_id:initial?.id || null,
    flow_start:{node_id:start?.nodeId || null,name:start?.name || null,status:start?'current':'missing'},
    states,...(contract.autoplay ? {autoplay:webClone(contract.autoplay),wrap:webClone(contract.wrap)} : {})};
}

async function webInteractionApply(figma, plan, created) {
  const page=figma.currentPage, design=plan.web_design, interaction=webInteraction(design);
  if (!interaction) return null;
  const {contract, routes: routesFor} = interaction;
  const frames=webInteractionFrames(page,design,contract);
  const before=webInteractionRead(figma,plan);
  // Only newly authored state frames can receive listeners. Existing edits remain inspectable.
  for (const state of before.states) {
    if (!created.has(state.frame_id) && state.status!=='current')
      throw Error('Prototype interaction changed on '+state.screen_id+'; preserving the edited frame');
  }
  const initial=frames.get(contract.initialState);
  if (!created.has(initial.id) && before.flow_start.status!=='current') throw Error('Prototype flow start changed; preserving its current configuration');
  for (const state of contract.states) {
    const frame=frames.get(state.id);
    if (!created.has(frame.id)) continue;
    for (const route of routesFor(contract,state,frames,design)) {
      let node;
      if (route.kind==='hotspot') {
        node=figma.createFrame();frame.appendChild(node);node.name=route.name;
        node.resize(route.width,route.height);node.x=route.x;node.y=route.y;node.fills=[];node.strokes=[];node.opacity=0;
        node.setPluginData(WEB_HOTSPOT,route.key);
        if (route.side) node.setPluginData('figma-flow-carousel-side',route.side);
      } else node=webInteractionTarget(frame,route);
      if (!node) throw Error('Missing prototype source for '+route.edge.id);
      // At a physical boundary, staying put is represented by the absence of a navigation reaction.
      if (route.reactions.length) {
        try { await node.setReactionsAsync(route.reactions); }
        catch (error) { throw Error('Figma rejected '+state.id+'/'+route.edge.trigger+': '+String(error.message||error)); }
      }
    }
    frame.setPluginData(interaction.groupKey,contract.frameKey);frame.setPluginData(interaction.stateKey,state.id);
  }
  if (!(page.flowStartingPoints || []).some(start=>start.nodeId===initial.id)) {
    page.flowStartingPoints=[...(page.flowStartingPoints || []),{nodeId:initial.id,name:interaction.flowName+' · '+contract.frameKey}];
  }
  const observed=webInteractionRead(figma,plan);
  if (observed.status!=='current') throw Error('Native prototype interactions differ after linking: '+JSON.stringify(observed).slice(0,900));
  return observed;
}

function webSceneValue(node, includeTextStyle = true, includeMaskState = true) {
  const plain = value => {
    try { return JSON.parse(JSON.stringify(value)); }
    catch (_) { return String(value); }
  };
  const paints = value => Array.isArray(value) ? value.map(paint => ({
    type: paint.type, color: plain(paint.color), opacity: paint.opacity, visible: paint.visible, videoHash: paint.videoHash,
    blendMode: paint.blendMode, scaleMode: paint.scaleMode, imageHash: paint.imageHash,
    imageTransform: plain(paint.imageTransform), rotation: paint.rotation, filters: plain(paint.filters),
    gradientStops: plain(paint.gradientStops), gradientTransform: plain(paint.gradientTransform),
  })) : null;
  const scene = {
    type: node.type,
    name: node.name,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    opacity: node.opacity,
    visible: node.visible,
    locked: node.locked,
    rotation: node.rotation,
    fills: paints(node.fills),
    strokes: paints(node.strokes),
    effects: plain(node.effects),
    strokeWeight: node.strokeWeight,
    // Per-side weights only when they differ, so uniform strokes keep their earlier fingerprint.
    ...(typeof node.strokeWeight !== 'number' && typeof node.strokeTopWeight === 'number'
      ? { strokeSides: [node.strokeTopWeight, node.strokeRightWeight, node.strokeBottomWeight, node.strokeLeftWeight] } : {}),
    strokeAlign: node.strokeAlign,
    cornerRadius: node.cornerRadius,
    corners: ['topLeftRadius','topRightRadius','bottomLeftRadius','bottomRightRadius'].map(key => node[key]),
    boundVariables: plain(node.boundVariables),
    fillStyleId: node.fillStyleId,
    strokeStyleId: node.strokeStyleId,
    effectStyleId: node.effectStyleId,
    clipsContent: node.clipsContent,
    // Preserve the key order of unversioned snapshots when mask state is included.
    ...(includeMaskState === 'unversioned' ? { isMask: node.isMask, maskType: node.maskType } : {}),
    webComponentMainId: node.getPluginData?.(WEB_COMPONENT_MAIN) || null,
    layoutMode: node.layoutMode,
    paddingLeft: node.paddingLeft,
    paddingRight: node.paddingRight,
    paddingTop: node.paddingTop,
    paddingBottom: node.paddingBottom,
  };
  if (includeMaskState === true) {
    scene.isMask = node.isMask;
    scene.maskType = node.maskType;
  }
  if (includeTextStyle) scene.webTextStyle = node.getPluginData?.(WEB_TEXT_STYLE) || null;
  if (node.type === 'TEXT') {
    scene.characters = node.characters;
    scene.fontName = typeof node.fontName === 'object' ? node.fontName : String(node.fontName);
    scene.fontSize = typeof node.fontSize === 'number' ? node.fontSize : null;
    scene.fontStyle = node.fontStyle;
    scene.textStyleId = node.textStyleId;
    scene.lineHeight = plain(node.lineHeight);
    scene.letterSpacing = plain(node.letterSpacing);
    scene.textAlignHorizontal = node.textAlignHorizontal;
    scene.textAlignVertical = node.textAlignVertical;
    scene.textAutoResize = node.textAutoResize;
    scene.textTruncation = node.textTruncation;
    scene.textDecoration = node.textDecoration;
    scene.textCase = node.textCase;
    scene.paragraphIndent = node.paragraphIndent;
    scene.paragraphSpacing = node.paragraphSpacing;
    scene.leadingTrim = node.leadingTrim;
    if (typeof node.getStyledTextSegments === 'function') {
      scene.textSegments = node.getStyledTextSegments([
        'fontName','fontSize','fills','textDecoration','letterSpacing','lineHeight','textCase','boundVariables',
      ]).map(segment => ({
        start: segment.start, end: segment.end, fontName: plain(segment.fontName), fontSize: segment.fontSize,
        fills: paints(segment.fills), textDecoration: segment.textDecoration, letterSpacing: plain(segment.letterSpacing),
        lineHeight: plain(segment.lineHeight), textCase: segment.textCase, boundVariables: plain(segment.boundVariables),
      }));
    }
  }
  if ('children' in node) scene.children = node.children.filter(child => child.getPluginData?.(WEB_HOTSPOT) === '')
    .map(child => webSceneValue(child, includeTextStyle, includeMaskState));
  return scene;
}

function webSceneHash(node, includeTextStyle = true, includeMaskState = true) {
  const scene = webSceneValue(node, includeTextStyle, includeMaskState);
  const source = JSON.stringify(scene);
  const states = [2166136261, 2246822519, 3266489917, 668265263];
  for (let index = 0; index < source.length; index++) {
    const code = source.charCodeAt(index);
    for (let state = 0; state < states.length; state++) {
      states[state] = Math.imul(states[state] ^ (code + state * 31), 16777619 + state * 2) >>> 0;
    }
  }
  return `${source.length}:${states.map(value => value.toString(16).padStart(8, '0')).join('')}`;
}

function webSceneMatches(node) {
  const stored = node.getPluginData(WEB_SCENE_HASH);
  if (node.getPluginData(WEB_SCENE_VERSION) === '2') {
    return stored === webSceneHash(node) || stored === webSceneHash(node, false);
  }
  // Unversioned imports can still carry the current exact scene digest. This
  // proves the mask state itself before trying older digests that omit masks.
  if (stored === webSceneHash(node) || stored === webSceneHash(node, true, 'unversioned')) return true;
  if (node.findAll(candidate => candidate.isMask === true).length) return false;
  return stored === webSceneHash(node, true, false) || stored === webSceneHash(node, false, false);
}

function webNodePaint(node, element) {
  const paint = element.paint || {};
  if (paint.radialGradient) {
    const { centerX, centerY, stops } = paint.radialGradient;
    // CSS's default ellipse touches the farthest corner. Figma maps
    // normalized layer coordinates into gradient space, centered at (½, ½).
    const radiusX = Math.SQRT2 * Math.max(centerX, 1 - centerX);
    const radiusY = Math.SQRT2 * Math.max(centerY, 1 - centerY);
    const scaleX = 0.5 / radiusX;
    const scaleY = 0.5 / radiusY;
    const fill = {
      type: 'GRADIENT_RADIAL',
      gradientTransform: [[scaleX, 0, 0.5 - centerX * scaleX], [0, scaleY, 0.5 - centerY * scaleY]],
      gradientStops: stops.map(stop => {
        const value = webColor(stop.color);
        return { position: stop.position, color: { ...value.color, a: value.opacity } };
      }),
    };
    node.fills = paint.background ? [fill, webSolid(paint.background)] : [fill];
  }
  else if (paint.background) node.fills = [webSolid(paint.background)];
  else if (node.type === 'RECTANGLE' || node.type === 'FRAME' || node.type === 'COMPONENT') node.fills = [];
  webStrokes(node, paint);
  if (Number.isFinite(paint.borderRadius)) node.cornerRadius = Math.min(paint.borderRadius, element.box.width / 2, element.box.height / 2);
  if (Number.isFinite(paint.opacity)) node.opacity = paint.opacity;
  if (Array.isArray(paint.effects)) node.effects = webNativeEffects(paint.effects);
}

function webStrokes(node, paint) {
  if (paint.borderColor && paint.borderWidth > 0) {
    node.strokes = [webSolid(paint.borderColor)];
    node.strokeWeight = paint.borderWidth;
  } else if (paint.borderColor && paint.borderSides && !(paint.borderSideColors && node.type === 'FRAME')) {
    // A CSS border sits inside the border box, one side at a time.
    node.strokes = [webSolid(paint.borderColor)];
    node.strokeAlign = 'INSIDE';
    node.strokeTopWeight = paint.borderSides.top;
    node.strokeRightWeight = paint.borderSides.right;
    node.strokeBottomWeight = paint.borderSides.bottom;
    node.strokeLeftWeight = paint.borderSides.left;
  }
}

// Unequal solid side colors: one fill per painted edge inside the border box, beneath the frame's content.
function webBorderEdges(figma, frame, element, created) {
  const sides = element.paint?.borderSides, colors = element.paint?.borderSideColors;
  if (!sides || !colors || frame.type !== 'FRAME') return;
  const { width, height } = element.box;
  const middle = Math.max(0, height - sides.top - sides.bottom);
  const edges = { top: [0, 0, width, sides.top], right: [width - sides.right, sides.top, sides.right, middle],
    bottom: [0, height - sides.bottom, width, sides.bottom], left: [0, sides.top, sides.left, middle] };
  for (const side of ['top', 'right', 'bottom', 'left']) {
    if (!colors[side] || !(sides[side] > 0)) continue;
    const [x, y, w, h] = edges[side];
    const edge = figma.createRectangle();
    created.add(edge);
    edge.name = `Border ${side} · ${element.id}`;
    edge.resize(Math.max(0.01, w), Math.max(0.01, h));
    edge.x = x; edge.y = y;
    edge.fills = [webSolid(colors[side])];
    edge.strokes = [];
    edge.setPluginData(WEB_ELEMENT_ID, `${element.id}:border:${side}`);
    frame.appendChild(edge);
  }
}

function webNativeEffects(effects) {
  return effects.map(effect => effect.type === 'LAYER_BLUR'
    ? { type: 'LAYER_BLUR', blurType: 'NORMAL', radius: effect.radius, visible: true }
    : { type: effect.type, offset: { x: effect.x, y: effect.y }, radius: effect.blur, spread: effect.spread,
      color: { ...webColor(effect.color).color, a: webColor(effect.color).opacity }, blendMode: 'NORMAL', visible: true });
}

function webImagePaint(node, element) {
  const paint = element.paint || {};
  if (Number.isFinite(paint.borderRadius)) node.cornerRadius = Math.min(paint.borderRadius, element.box.width / 2, element.box.height / 2);
  if (Number.isFinite(paint.opacity)) node.opacity = paint.opacity;
  if (Array.isArray(paint.effects)) node.effects = webNativeEffects(paint.effects);
  webStrokes(node, paint);
}

function webFontStyle(text) {
  return ({ 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium',
    600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' })[Number(text.fontWeight)] || 'Regular';
}

function webResolveFontMap(available, screens) {
  if (!Array.isArray(available) || available.length > 20000) throw Error('Figma font list exceeds the bounded typography verification limit');
  const requests = new Map();
  for (const screen of screens) for (const element of screen.elements) {
    if (element.kind !== 'text' && !(element.kind === 'component' && element.text) && element.kind !== 'annotation') continue;
    const text = element.kind === 'annotation' ? { fontFamily: 'Inter', fontWeight: 400 } : element.text;
    const family = text.fontFamily || 'Inter';
    const style = webFontStyle(text);
    const key = `${family}\0${style}`;
    if (!requests.has(key)) requests.set(key, { family, style, key, requestedWeight: text.fontWeight ?? 400 });
  }
  const resolved = new Map();
  const fontKey = value => String(value).normalize('NFKC').toLowerCase().replace(/[\s_-]/g, '');
  for (const request of requests.values()) {
    const family = fontKey(request.family);
    const exact = available.find(font => fontKey(font.family) === family && fontKey(font.style) === fontKey(request.style));
    const familyRegular = available.find(font => fontKey(font.family) === family && fontKey(font.style) === 'regular');
    const resolvedFamily = family === 'geistsans' ? 'geist' : family;
    const alias = resolvedFamily !== family && available.find(font => fontKey(font.family) === resolvedFamily && fontKey(font.style) === fontKey(request.style));
    const fallback = exact || alias || familyRegular
      || available.find(font => fontKey(font.family) === 'inter' && fontKey(font.style) === 'regular')
      || available.find(font => fontKey(font.style) === 'regular');
    if (!fallback) throw Error('No regular native font is available');
    const exactWeight = [100, 200, 300, 400, 500, 600, 700, 800, 900].includes(Number(request.requestedWeight));
    resolved.set(request.key, { font: fallback, fallback: exact && exactWeight ? null : {
      requested: { family: request.family, weight: request.requestedWeight }, used: fallback,
    } });
  }
  return resolved;
}

async function webAvailableFonts(figma) {
  if (WEB_AVAILABLE_FONT_CACHE.has(figma)) return WEB_AVAILABLE_FONT_CACHE.get(figma);
  const rows = await figma.listAvailableFontsAsync();
  if (!Array.isArray(rows) || rows.length > 20000
      || rows.some(row => !row?.fontName || typeof row.fontName.family !== 'string' || typeof row.fontName.style !== 'string')) {
    throw Error('Figma font list exceeds the bounded typography verification limit');
  }
  const fonts = rows.map(row => row.fontName);
  WEB_AVAILABLE_FONT_CACHE.set(figma, fonts);
  return fonts;
}

async function webResolveFonts(figma, screens) {
  if (!screens.length) return new Map();
  const available = await webAvailableFonts(figma);
  const resolved = webResolveFontMap(available, screens);
  await Promise.all([...resolved.values()].map(row => figma.loadFontAsync(row.font)));
  return resolved;
}

function webFontFor(element, fonts) {
  const text = element.kind === 'annotation' ? { fontFamily: 'Inter', fontWeight: 400 } : element.text;
  return fonts.get(`${text.fontFamily || 'Inter'}\0${webFontStyle(text)}`);
}

function webTextNode(figma, element, fonts, fallbackReport, layoutDrifts, created) {
  const text = element.kind === 'annotation'
    ? { characters: `Unsupported: ${element.label || element.id}`, fontFamily: 'Inter', fontWeight: 400, color: '#c02e25' }
    : element.text || {};
  const loaded = webFontFor(element, fonts);
  if (loaded.fallback) fallbackReport.push({ element_id: element.id, ...loaded.fallback });
  const node = figma.createText();
  created.add(node);
  node.fontName = loaded.font;
  node.characters = text.characters || '';
  if (Number.isFinite(text.fontSize) && text.fontSize > 0) node.fontSize = text.fontSize;
  if (Number.isFinite(text.lineHeight) && text.lineHeight > 0) node.lineHeight = { unit: 'PIXELS', value: text.lineHeight };
  if (Number.isFinite(text.letterSpacing)) node.letterSpacing = { unit: 'PIXELS', value: text.letterSpacing };
  const align = { left: 'LEFT', center: 'CENTER', right: 'RIGHT', justified: 'JUSTIFIED' }[String(text.textAlign || text.textAlignHorizontal || 'left').toLowerCase()];
  if (align) node.textAlignHorizontal = align;
  if (element.kind === 'component') node.textAlignVertical = 'CENTER';
  const color = text.color || element.paint?.color;
  if (text.linearGradient) node.fills = [webTextGradientPaint(text.linearGradient)];
  else if (color) node.fills = [webSolid(color)];
  if (text.paintApproximation === 'first-gradient-stop') {
    fallbackReport.push({ element_id: element.id, type: 'text-gradient', status: 'solid-color-fallback', reason: 'The captured CSS text gradient was unsupported; using its first gradient stop.' });
  }
  node.textAutoResize = 'WIDTH_AND_HEIGHT';
  node.setPluginData(WEB_TEXT_STYLE, webTextStyleRecord(element, loaded.font));
  if (element.kind !== 'annotation') {
    const observedWidth = element.kind === 'component' ? webLabelBounds(element).width : element.box.width;
    const difference = node.width - observedWidth;
    if (Math.abs(difference) > 1) layoutDrifts.push({ element_id: element.id, observed_width: observedWidth, native_width: node.width, drift: difference });
  }
  return node;
}

function webTextAlignment(element) {
  return String(element.text?.textAlign || element.text?.textAlignHorizontal || 'left').toLowerCase();
}

function webLabelBounds(element) {
  return element.props?.labelBox || { x: 0, y: 0, width: element.box.width, height: element.box.height };
}

function webComponentFamily(element, fonts) {
  const bounds = webLabelBounds(element);
  const alignment = webTextAlignment(element);
  const horizontal = alignment === 'center' ? 0 : alignment === 'right'
    ? element.box.width - bounds.x - bounds.width : bounds.x;
  const verticalOffset = bounds.y + bounds.height / 2 - element.box.height / 2;
  const vertical = Math.abs(verticalOffset) <= 1 ? 'CENTER' : verticalOffset < 0 ? 'MIN' : 'MAX';
  const verticalPadding = vertical === 'MIN' ? bounds.y : vertical === 'MAX' ? element.box.height - bounds.y - bounds.height : 0;
  const text = element.text || {};
  const loaded = element.text ? webFontFor(element, fonts)?.font : null;
  const paint = element.paint || {};
  const textColor = text.color || paint.color || null;
  return JSON.stringify({
    componentKey: element.componentKey,
    layout: [alignment, Number(horizontal.toFixed(2)), vertical, Number(verticalPadding.toFixed(2)),
      Number(bounds.height.toFixed(2))],
    typography: element.text ? {
      fontFamily: loaded?.family || text.fontFamily || 'Inter',
      fontStyle: loaded?.style || webFontStyle(text),
      fontSize: Number.isFinite(text.fontSize) ? text.fontSize : null,
      fontWeight: Number.isFinite(Number(text.fontWeight)) ? Number(text.fontWeight) : 400,
      lineHeight: Number.isFinite(text.lineHeight) ? text.lineHeight : null,
      letterSpacing: Number.isFinite(text.letterSpacing) ? text.letterSpacing : null,
      textAlign: alignment,
      color: textColor,
    } : null,
    paint: {
      background: paint.background || null,
      borderColor: paint.borderColor || null,
      borderWidth: paint.borderWidth || 0,
      ...(paint.borderSides ? { borderSides: paint.borderSides, borderSideColors: paint.borderSideColors || null } : {}),
      borderRadius: paint.borderRadius || 0,
      opacity: paint.opacity ?? 1,
      radialGradient: paint.radialGradient || null,
    },
  });
}

function webConfigureComponent(node, element) {
  if (!element.text) return;
  const alignment = webTextAlignment(element);
  const bounds = webLabelBounds(element);
  node.layoutMode = 'HORIZONTAL';
  node.primaryAxisSizingMode = 'FIXED';
  node.counterAxisSizingMode = 'FIXED';
  node.primaryAxisAlignItems = alignment === 'center' ? 'CENTER' : alignment === 'right' ? 'MAX' : 'MIN';
  node.counterAxisAlignItems = Math.abs(bounds.y + bounds.height / 2 - element.box.height / 2) <= 1
    ? 'CENTER' : bounds.y < element.box.height / 2 ? 'MIN' : 'MAX';
  node.paddingLeft = alignment === 'left' ? bounds.x : 0;
  node.paddingRight = alignment === 'right' ? element.box.width - bounds.x - bounds.width : 0;
  node.paddingTop = node.counterAxisAlignItems === 'MIN' ? bounds.y : 0;
  node.paddingBottom = node.counterAxisAlignItems === 'MAX' ? element.box.height - bounds.y - bounds.height : 0;
  node.itemSpacing = 0;
}

function webCreateElement(figma, element, fallbackReport, mains, assets, fonts, videos, imageMains = new Map()) {
  if (element.kind === 'frame') return figma.createFrame();
  const family = element.kind === 'component' ? webComponentFamily(element, fonts) : null;
  if (family && mains.has(family)) {
    const main = mains.get(family);
    const instance = main.createInstance();
    instance.setPluginData(WEB_COMPONENT_MAIN, main.id);
    return instance;
  }
  if (family) {
    const node = figma.createComponent();
    webConfigureComponent(node, element);
    mains.set(family, node);
    return node;
  }
  if (element.kind === 'image') {
    if (element.componentKey) {
      const main = imageMains.get(element.componentKey);
      if (main) {
        const instance = main.createInstance();
        instance.setPluginData(WEB_COMPONENT_MAIN, main.id);
        instance.setPluginData(WEB_IMAGE_COMPONENT_KEY, element.componentKey);
        return instance;
      }
      const node = figma.createComponent();
      node.setPluginData(WEB_IMAGE_COMPONENT_KEY, element.componentKey);
      node.fills = [{ type: 'IMAGE', imageHash: assets[element.asset.sha256], scaleMode: element.objectFit === 'contain' ? 'FIT' : 'FILL' }];
      imageMains.set(element.componentKey, node);
      return node;
    }
    const node = figma.createRectangle();
    node.fills = [{ type: 'IMAGE', imageHash: assets[element.asset.sha256], scaleMode: element.objectFit === 'contain' ? 'FIT' : 'FILL' }];
    return node;
  }
  if (element.kind === 'video') {
    const video = videos[element.asset.sha256];
    const node = figma.createRectangle();
    node.fills = video.mode === 'native'
      ? [{ type: 'VIDEO', videoHash: video.videoHash, scaleMode: element.objectFit === 'contain' ? 'FIT' : 'FILL' }]
      : [{ type: 'IMAGE', imageHash: assets[element.fallbackAsset.sha256], scaleMode: element.objectFit === 'contain' ? 'FIT' : 'FILL' }];
    if (video.mode === 'fallback') fallbackReport.push({ element_id: element.id, type: 'video', status: 'poster-fallback', reason: video.reason });
    return node;
  }
  if (element.kind === 'vector') return figma.createNodeFromSvg(element.svg);
  return figma.createRectangle();
}

function webPosition(node, element, parentElement) {
  if (node.type === 'TEXT') {
    const alignment = webTextAlignment(element);
    const offset = alignment === 'center' ? (element.box.width - node.width) / 2
      : alignment === 'right' ? element.box.width - node.width : 0;
    node.x = element.box.x + offset - (parentElement?.box.x || 0);
    node.y = element.box.y - (parentElement?.box.y || 0);
    return;
  }
  node.x = element.box.x - (parentElement?.box.x || 0);
  node.y = element.box.y - (parentElement?.box.y || 0);
  node.resize(Math.max(0.01, element.box.width), Math.max(0.01, element.box.height));
}

function webCreateTextOverride(instance, element, fonts, fallbackReport, layoutDrifts) {
  if (!element.text) return;
  const labels = instance.findAll(node => node.type === 'TEXT');
  if (labels.length !== 1) throw Error('Repeated component must expose exactly one text label for override');
  const loaded = webFontFor(element, fonts);
  if (loaded.fallback) fallbackReport.push({ element_id: element.id, ...loaded.fallback });
  labels[0].characters = element.text.characters || '';
  webVerifyTextTypography(labels[0], element, loaded.font);
  labels[0].setPluginData(WEB_TEXT_STYLE, webTextStyleRecord(element, loaded.font));
  const observedWidth = webLabelBounds(element).width;
  const difference = labels[0].width - observedWidth;
  if (Math.abs(difference) > 1) layoutDrifts.push({ element_id: element.id, observed_width: observedWidth, native_width: labels[0].width, drift: difference });
}

function webTextInput(element) {
  return element.kind === 'annotation'
    ? { characters: `Unsupported: ${element.label || element.id}`, fontFamily: 'Inter', fontWeight: 400, color: '#c02e25' }
    : element.text || {};
}

function webTextStyleSpec(element) {
  const text = webTextInput(element);
  const spec = {
    fontFamily: text.fontFamily || 'Inter', fontStyle: webFontStyle(text),
    fontSize: Number.isFinite(text.fontSize) ? text.fontSize : null,
    fontWeight: Number.isFinite(Number(text.fontWeight)) ? Number(text.fontWeight) : 400,
    lineHeight: Number.isFinite(text.lineHeight) ? text.lineHeight : null,
    letterSpacing: Number.isFinite(text.letterSpacing) ? text.letterSpacing : null,
    textAlignHorizontal: ({ left: 'LEFT', center: 'CENTER', right: 'RIGHT', justified: 'JUSTIFIED',
      start: 'LEFT', end: 'RIGHT' })[String(text.textAlign || text.textAlignHorizontal || 'left').toLowerCase()] || 'LEFT',
    color: text.color || element.paint?.color || null,
  };
  if (text.linearGradient) spec.linearGradient = text.linearGradient;
  if (text.paintApproximation) spec.paintApproximation = text.paintApproximation;
  return spec;
}

function webTextStyleRecord(element, font) {
  return JSON.stringify({ schema: 1, element_id: element.id, requested: webTextStyleSpec(element),
    native_font: { family: font.family, style: font.style } });
}

function webStoredTextFont(textNode, element) {
  const raw = textNode.getPluginData(WEB_TEXT_STYLE);
  if (!raw) return null;
  let record;
  try { record = JSON.parse(raw); }
  catch (_) { throw Error(`Stored component text style metadata is invalid for ${element.id}`); }
  if (!record || record.schema !== 1 || record.element_id !== element.id
      || JSON.stringify(record.requested) !== JSON.stringify(webTextStyleSpec(element))
      || typeof record.native_font?.family !== 'string' || typeof record.native_font?.style !== 'string') {
    throw Error(`Stored component text style metadata differs from the canonical graph for ${element.id}`);
  }
  return record.native_font;
}

function webVerifyTextTypography(textNode, element, expectedFont) {
  if (!textNode.characters.length) return;
  const start = 0, end = textNode.characters.length;
  const font = textNode.getRangeFontName(start, end);
  if (font === figma.mixed || font.family !== expectedFont.family || font.style !== expectedFont.style) {
    throw Error(`Imported component text font differs from the captured typography for ${element.id}`);
  }
  const expectedText = webTextInput(element);
  if (Number.isFinite(expectedText.fontSize)) {
    const fontSize = textNode.getRangeFontSize(start, end);
    if (fontSize === figma.mixed || Math.abs(fontSize - expectedText.fontSize) > 0.01) {
      throw Error(`Imported component text size differs from the captured typography for ${element.id}`);
    }
  }
  if (Number.isFinite(expectedText.lineHeight) && expectedText.lineHeight > 0) {
    const lineHeight = textNode.getRangeLineHeight(start, end);
    if (lineHeight === figma.mixed || lineHeight.unit !== 'PIXELS'
        || Math.abs(lineHeight.value - expectedText.lineHeight) > 0.01) {
      throw Error(`Imported component text line height differs from the captured typography for ${element.id}`);
    }
  }
  if (Number.isFinite(expectedText.letterSpacing)) {
    if (typeof textNode.getRangeLetterSpacing !== 'function') {
      throw Error(`Native text letter spacing cannot be read for ${element.id}`);
    }
    const letterSpacing = textNode.getRangeLetterSpacing(start, end);
    if (letterSpacing === figma.mixed || !letterSpacing || typeof letterSpacing !== 'object'
        || letterSpacing.unit !== 'PIXELS' || typeof letterSpacing.value !== 'number'
        || !Number.isFinite(letterSpacing.value)
        || Math.abs(letterSpacing.value - expectedText.letterSpacing) > 0.01) {
      throw Error(`Imported text letter spacing differs from the captured typography for ${element.id}`);
    }
  }
  const color = expectedText.color || element.paint?.color;
  if (expectedText.linearGradient) {
    const actual = textNode.getRangeFills(start, end);
    const gradient = actual === figma.mixed ? null : actual.find(paint => paint.type === 'GRADIENT_LINEAR');
    const expected = webTextGradientPaint(expectedText.linearGradient);
    const transformMatches = Array.isArray(gradient?.gradientTransform) && gradient.gradientTransform.length === 2
      && expected.gradientTransform.every((row, i) => Array.isArray(gradient.gradientTransform[i])
        && row.every((value, j) => Math.abs(value - gradient.gradientTransform[i][j]) <= 0.001));
    if (!gradient || gradient.gradientStops?.length !== expected.gradientStops.length
        || gradient.gradientStops.some((stop, index) => Math.abs(stop.position - expected.gradientStops[index].position) > 0.001
          || Math.abs(stop.color.r - expected.gradientStops[index].color.r) > 0.001
          || Math.abs(stop.color.g - expected.gradientStops[index].color.g) > 0.001
          || Math.abs(stop.color.b - expected.gradientStops[index].color.b) > 0.001
          || Math.abs((stop.color.a ?? 1) - expected.gradientStops[index].color.a) > 0.001)
        || !transformMatches) {
      throw Error(`Imported text gradient differs from the captured CSS gradient for ${element.id}`);
    }
  } else if (color) {
    const actual = textNode.getRangeFills(start, end);
    const solid = actual === figma.mixed ? null : actual.find(paint => paint.type === 'SOLID');
    const expected = webColor(color);
    if (!solid || Math.abs(solid.color.r - expected.color.r) > 0.001
        || Math.abs(solid.color.g - expected.color.g) > 0.001
        || Math.abs(solid.color.b - expected.color.b) > 0.001
        || Math.abs((solid.opacity ?? 1) - expected.opacity) > 0.001) {
      throw Error(`Imported component text fill differs from the captured typography for ${element.id}`);
    }
  }
  const expectedAlignment = ({ left: 'LEFT', center: 'CENTER', right: 'RIGHT', justified: 'JUSTIFIED',
    start: 'LEFT', end: 'RIGHT' })[
    String(expectedText.textAlign || expectedText.textAlignHorizontal || 'left').toLowerCase()];
  if (expectedAlignment && textNode.textAlignHorizontal !== expectedAlignment) {
    throw Error(`Imported component text alignment differs from the captured typography for ${element.id}`);
  }
}

async function webVerifyScreenTypography(figma, plan, frame, screen) {
  if (!Array.isArray(screen.elements) || screen.elements.length > 1500) {
    throw Error(`Typography verification scope is invalid for ${screen.id}`);
  }
  const elementsById = new Map();
  for (const node of frame.findAll(child => Boolean(child.getPluginData(WEB_ELEMENT_ID)))) {
    const elementId = node.getPluginData(WEB_ELEMENT_ID);
    if (elementsById.has(elementId)) throw Error(`Duplicate owned element ID ${elementId} in ${screen.id}`);
    elementsById.set(elementId, node);
  }
  const checks = [];
  for (const element of screen.elements) {
    if (element.kind !== 'text' && element.kind !== 'annotation'
        && !(element.kind === 'component' && element.text)) continue;
    const owned = elementsById.get(element.id);
    if (!owned) throw Error(`Owned text element ${element.id} is missing from ${screen.id}`);
    let textNode = owned;
    if (element.kind === 'component') {
      const labels = owned.findAll(node => node.type === 'TEXT');
      if (labels.length !== 1) throw Error(`Component label count differs from the graph for ${element.id}`);
      textNode = labels[0];
    }
    if (textNode.type !== 'TEXT') throw Error(`Owned text element ${element.id} changed native type`);
    const nativeFont = webStoredTextFont(textNode, element);
    if (nativeFont) {
      webVerifyTextTypography(textNode, element, nativeFont);
      continue;
    }
    const requested = webTextStyleSpec(element);
    const length = textNode.characters.length;
    const observedFont = length ? textNode.getRangeFontName(0, length) : null;
    if (observedFont && observedFont !== figma.mixed
        && observedFont.family === requested.fontFamily && observedFont.style === requested.fontStyle) {
      webVerifyTextTypography(textNode, element,
        { family: requested.fontFamily, style: requested.fontStyle });
    } else {
      checks.push({ textNode, element });
    }
  }
  if (checks.length) {
    const fonts = webResolveFontMap(await webAvailableFonts(figma),
      [{ elements: checks.map(check => check.element) }]);
    nativeEditScope(figma, plan);
    for (const check of checks) {
      const expected = webFontFor(check.element, fonts);
      if (!expected) throw Error(`No verified native font is available for ${check.element.id}`);
      webVerifyTextTypography(check.textNode, check.element, expected.font);
    }
  }
}

function webCreateMaskWrapper(figma, element, created, content) {
  const masks = element.paint.alphaMasks || (element.paint.alphaMask ? [{ kind: 'linear', ...element.paint.alphaMask }] : []);
  let host = content || null;
  for (const [index, maskData] of masks.entries()) {
    const wrapper = figma.createFrame();
    created.add(wrapper);
    wrapper.name = `${index === 0 ? 'Mask wrapper' : `Mask wrapper ${index + 1}`} · ${element.id}`;
    wrapper.fills = [];
    wrapper.layoutMode = 'NONE';
    wrapper.clipsContent = false;
    wrapper.resize(element.box.width, element.box.height);
    const mask = figma.createRectangle();
    created.add(mask);
    mask.name = `Alpha mask ${index + 1} · ${element.id}`;
    mask.x = 0; mask.y = 0;
    mask.resize(element.box.width, element.box.height);
    const radial = maskData.kind === 'radial';
    let gradientTransform;
    if (radial) {
      const radiusX = Math.SQRT2 * Math.max(maskData.centerX, 1 - maskData.centerX);
      const radiusY = Math.SQRT2 * Math.max(maskData.centerY, 1 - maskData.centerY);
      const scaleX = 0.5 / radiusX, scaleY = 0.5 / radiusY;
      gradientTransform = [[scaleX, 0, 0.5 - maskData.centerX * scaleX], [0, scaleY, 0.5 - maskData.centerY * scaleY]];
    } else gradientTransform = maskData.angle === 180
      ? [[0, 1, 0], [-1, 0, 1]] : [[1, 0, 0], [0, 1, 0]];
    mask.fills = [{ type: radial ? 'GRADIENT_RADIAL' : 'GRADIENT_LINEAR', gradientTransform,
      gradientStops: maskData.stops.map(stop => {
      const value = webColor(stop.color);
      return { position: stop.position, color: { ...value.color, a: value.opacity } };
      }) }];
    mask.strokes = [];
    mask.isMask = true;
    mask.maskType = 'ALPHA';
    mask.setPluginData(WEB_ELEMENT_ID, `${element.id}:mask:${index + 1}`);
    wrapper.appendChild(mask);
    host = wrapper;
    if (content) {
      content.x = 0; content.y = 0;
      wrapper.appendChild(content);
    }
    // The next mask wraps the previous mask plus its content.
    content = wrapper;
  }
  return host;
}

function webCreateScreen(figma, screen, graph, created, baselines, fonts, x, images, videos, imageMains) {
  const fallbackReport = [];
  const layoutDrifts = [];
  const root = figma.createFrame();
  created.add(root);
  root.name = screen.title || screen.id;
  root.resize(screen.layout.width, screen.layout.height);
  root.x = x;
  root.y = 0;
  root.clipsContent = true;
  root.layoutMode = 'NONE';
  root.fills = screen.layout.background ? [webSolid(screen.layout.background)] : [];
  root.setPluginData(WEB_DESIGN_KEY, `${graph.graph_id}/${screen.id}`);
  root.setPluginData(WEB_DESIGN_HASH, graph.graph_sha256);
  root.setPluginData(WEB_SCENE_VERSION, '2');
  figma.currentPage.appendChild(root);

  const frameElements = screen.elements.filter(element => element.kind === 'frame');
  const frames = new Map();
  for (const element of frameElements) {
    const frame = webCreateElement(figma, element, fallbackReport, new Map(), graph.assets, fonts, videos, imageMains);
    created.add(frame);
    frame.clipsContent = element.clipsContent === true;
    frame.layoutMode = 'NONE';
    webNodePaint(frame, element);
    webBorderEdges(figma, frame, element, created);
    let host = frame;
    if (element.paint?.alphaMask || element.paint?.alphaMasks) host = webCreateMaskWrapper(figma, element, created, frame);
    frames.set(element.id, {frame, host, element});
  }

  const mains = new Map();
  for (const element of screen.elements) {
    const path = element.path || [];
    const owner = frames.get(path[path.length - 1]);
    const parentElement = owner?.element;
    const parent = owner?.frame || root;
    const family = element.kind === 'component' ? webComponentFamily(element, fonts) : null;
    const node = element.kind === 'frame' ? frames.get(element.id).frame
      : element.kind === 'text' || element.kind === 'annotation'
      ? webTextNode(figma, element, fonts, fallbackReport, layoutDrifts, created)
      : webCreateElement(figma, element, fallbackReport, mains, images, fonts, videos, imageMains);
    created.add(node);
    node.setPluginData(WEB_ELEMENT_ID, element.id);
    const label = element.name || element.text?.characters || element.label || element.kind;
    node.name = label.slice(0, 100) + ' · ' + element.id;
    if (element.kind === 'component' && element.text && mains.get(family) === node) {
      const label = webTextNode(figma, element, fonts, fallbackReport, layoutDrifts, created);
      label.name = 'label';
      node.appendChild(label);
      label.layoutSizingHorizontal = 'HUG';
      label.layoutSizingVertical = 'HUG';
    }
    if (element.kind === 'component' && mains.get(family) === node) webNodePaint(node, element);
    if (element.kind === 'frame' && element.paint?.borderSideColors && element.paint.borderRadius > 0) fallbackReport.push({ element_id: element.id,
      type: 'border-colors', status: 'square-edge-approximation', reason: 'Separate edge fills do not follow the rounded corners.' });
    if (element.kind !== 'frame' && element.paint?.borderSideColors) fallbackReport.push({ element_id: element.id, type: 'border-colors',
      status: 'widest-color-fallback', reason: 'Separate edge colors apply to frames; this layer uses its widest border color.' });
    if (element.kind === 'component' && mains.get(family) !== node && node.type === 'INSTANCE') webCreateTextOverride(node, element, fonts, fallbackReport, layoutDrifts);
    if ((element.kind === 'image' && node.type !== 'INSTANCE') || element.kind === 'video') webImagePaint(node, element);
    else if (element.kind === 'vector' && Number.isFinite(element.paint?.opacity)) node.opacity = element.paint.opacity;
    else if (element.kind !== 'text' && element.kind !== 'vector' && element.kind !== 'frame' && element.kind !== 'image') webNodePaint(node, element);
    webPosition(node, element, parentElement);
    if (element.kind === 'frame') {
      const record = frames.get(element.id);
      if (record.host !== node) {
        record.host.x = node.x; record.host.y = node.y;
        node.x = 0; node.y = 0;
      }
      (parentElement ? frames.get(parentElement.id).frame : root).appendChild(record.host);
    } else if (element.paint?.alphaMask || element.paint?.alphaMasks) {
      const x = node.x, y = node.y;
      const host = webCreateMaskWrapper(figma, element, created, node);
      host.x = x; host.y = y;
      parent.appendChild(host);
    }
    else parent.appendChild(node);
  }
  const sceneHash = webSceneHash(root);
  root.setPluginData(WEB_SCENE_HASH, sceneHash);
  baselines.set(root, sceneHash);
  return {
    screen_id: screen.id,
    frame_id: root.id,
    reused: false,
    editable: true,
    editable_node_count: root.findAll(node => ['TEXT', 'RECTANGLE', 'FRAME', 'INSTANCE', 'COMPONENT'].includes(node.type)).length,
    fallbacks: fallbackReport,
    layout_drifts: layoutDrifts,
    unsupported: [...screen.elements.filter(element => element.kind === 'annotation').map(element => ({ element_id: element.id, label: element.label || element.id })),
      ...(screen.coverage?.omissions || []).map(row => ({ element_id: row.elementId, label: row.reason }))],
    gradients: screen.elements.filter(element => element.paint?.radialGradient).map(element => ({ element_id: element.id, stop_count: element.paint.radialGradient.stops.length })),
    viewport: { width: screen.layout.width, height: screen.layout.height },
  };
}

// The applied range and whether the lowest captured text actually sits inside the native frame.
function webCoverage(frame, screen) {
  const coverage = screen?.coverage;
  if (!coverage) return undefined;
  const last = coverage.lastText;
  let status = null;
  if (last) {
    const node = frame.findAll(item => item.getPluginData(WEB_ELEMENT_ID) === last.elementId)[0];
    let y = 0, cursor = node;
    while (cursor && cursor !== frame) { y += cursor.y; cursor = cursor.parent; }
    status = node && cursor === frame && node.visible !== false && y + node.height <= frame.height + 1 ? 'verified' : 'missing';
  }
  const reasons = status === 'missing' ? [...coverage.reasons, 'last captured text is not inside the Figma frame'] : coverage.reasons;
  return { requested_extent: coverage.requestedExtent, extent: coverage.extent, height: frame.height,
    complete: coverage.complete && status !== 'missing', reasons, last_text: last ? { element_id: last.elementId, status } : null };
}

function webRollback(created, baselines, synchronousFailure) {
  const roots = [...created].filter(node => {
    let parent = node.parent;
    while (parent) {
      if (created.has(parent)) return false;
      parent = parent.parent;
    }
    return true;
  });
  const conflicts = [];
  for (const node of roots.reverse()) {
    try {
      if (!synchronousFailure && (!baselines.has(node) || webSceneHash(node) !== baselines.get(node))) {
        conflicts.push(node.id);
        continue;
      }
      node.remove();
    } catch (_) {
      conflicts.push(node.id);
    }
  }
  return conflicts;
}

async function webBounded(promise, timeoutMs, message) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => { timer = setTimeout(() => reject(Error(message)), timeoutMs); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function webPreviewNeedsWarmup(screen, receiptScreen, videos) {
  return !receiptScreen.reused && screen.elements.some(element => element.kind === 'image'
    || (element.kind === 'video' && videos[element.asset.sha256]?.mode === 'fallback'));
}

async function webExportPreview(frame, scale, warmup) {
  const options = { format: 'PNG', constraint: { type: 'SCALE', value: scale } };
  const deadline = Date.now() + 45_000;
  const render = () => {
    const remaining = deadline - Date.now();
    const message = 'Figma did not finish the requested screen preview export';
    if (remaining <= 0) throw Error(message);
    return webBounded(frame.exportAsync(options), remaining, message);
  };
  if (warmup) await render();
  return render();
}

async function webResolveImages(figma, plan, screens) {
  const imageHashes = new Set(screens.flatMap(screen => screen.elements.flatMap(element =>
    element.kind === 'image' ? [element.asset.sha256]
      : element.kind === 'video' ? [element.fallbackAsset.sha256] : [])));
  const resolved = {};
  for (const hash of imageHashes) {
    nativeEditScope(figma, plan);
    const bytes = webDecodeBase64(plan.web_design.assets[hash]);
    const image = figma.createImage(bytes);
    const stored = figma.getImageByHash(image.hash);
    if (!stored || typeof stored.getSizeAsync !== 'function') throw Error(`Native image ${hash} is unavailable for decode verification`);
    const size = await webBounded(stored.getSizeAsync(), 10_000, `Timed out decoding native image ${hash}`);
    nativeEditScope(figma, plan);
    if (!size || !Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) {
      throw Error(`Native image ${hash} decoded to invalid dimensions`);
    }
    resolved[hash] = image.hash;
  }
  return resolved;
}

async function webResolveVideos(figma, plan, screens) {
  const resolved = {};
  for (const element of screens.flatMap(screen => screen.elements.filter(item => item.kind === 'video'))) {
    nativeEditScope(figma, plan);
    let error = null;
    try {
      const video = await webBounded(figma.createVideoAsync(webDecodeBase64(plan.web_design.assets[element.asset.sha256])),
        30_000, `Timed out creating native video ${element.id}`);
      if (!video || typeof video.hash !== 'string' || !video.hash) throw Error('Figma returned no video hash');
      const check = typeof figma.getVideoByHash === 'function' ? figma.getVideoByHash(video.hash) : video;
      if (!check || check.hash !== video.hash) throw Error('Native video hash readback failed');
      if (typeof check.getSizeAsync === 'function') {
        const size = await webBounded(check.getSizeAsync(), 10_000, `Timed out decoding native video ${element.id}`);
        if (!size || !Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) {
          throw Error('Native video decoded to invalid dimensions');
        }
      }
      resolved[element.asset.sha256] = { mode: 'native', videoHash: video.hash };
    } catch (cause) {
      error = String(cause?.message || cause).slice(0, 240);
      const fallback = plan.web_design.assets[element.fallbackAsset.sha256];
      if (!fallback) throw Error(`Video ${element.id} failed and has no pinned frame fallback`);
      resolved[element.asset.sha256] = { mode: 'fallback', reason: error };
    }
    nativeEditScope(figma, plan);
  }
  return resolved;
}

async function webVerifyInstanceMains(figma, plan, frame) {
  nativeEditScope(figma, plan);
  const instances = frame.findAll(node => node.type === 'INSTANCE');
  const checks = instances.map(async instance => {
    const expected = instance.getPluginData(WEB_COMPONENT_MAIN);
    if (!expected || typeof instance.getMainComponentAsync !== 'function') throw Error('Imported instance main identity is not pinned');
    const main = await webBounded(instance.getMainComponentAsync(), 10_000, 'Timed out reading an imported instance main');
    if (!main || main.id !== expected) throw Error(`Imported instance ${instance.id} resolves to a different local main`);
    const imageFamily = instance.getPluginData(WEB_IMAGE_COMPONENT_KEY);
    const mainFamily = main.getPluginData(WEB_IMAGE_COMPONENT_KEY);
    if (imageFamily !== mainFamily) {
      throw Error(`Imported image instance ${instance.id} resolves to a different component family`);
    }
    return { instance_id: instance.id, main_id: main.id, ...(imageFamily ? {component_key: imageFamily} : {}) };
  });
  const result = await Promise.all(checks);
  nativeEditScope(figma, plan);
  return result;
}

async function webRead(figma, plan) {
  nativeEditScope(figma, plan);
  const screens = await Promise.all(plan.web_design.screens.map(async screen => {
    const key = `${plan.web_design.graph_id}/${screen.id}`;
    const frame = figma.currentPage.children.find(node => node.getPluginData(WEB_DESIGN_KEY) === key);
    if (!frame) return { screen_id: screen.id, status: 'missing', frame_id: null, editable_node_count: 0 };
    const hashMatches = frame.getPluginData(WEB_DESIGN_HASH) === plan.web_design.graph_sha256;
    const sceneMatches = webSceneMatches(frame);
    let componentMains = [];
    try {
      componentMains = await webVerifyInstanceMains(figma, plan, frame);
      await webVerifyScreenTypography(figma, plan, frame, screen);
    }
    catch (error) {
      return { screen_id: screen.id, status: 'changed', frame_id: frame.id,
        error: `${String(error.message || error)}. Existing frame was preserved; use a new graph ID for a corrected import.` };
    }
    return {
      screen_id: screen.id,
      status: hashMatches && sceneMatches ? 'current' : 'changed',
      frame_id: frame.id,
      editable_node_count: frame.findAll(node => ['TEXT', 'RECTANGLE', 'FRAME', 'INSTANCE', 'COMPONENT'].includes(node.type)).length,
      viewport: { width: frame.width, height: frame.height },
      scene_fingerprint: frame.getPluginData(WEB_SCENE_HASH),
      component_mains: componentMains,
    };
  }));
  nativeEditScope(figma, plan);
  return { schema: 'figma-flow-web-design-receipt-v1', graph_id: plan.web_design.graph_id, graph_sha256: plan.web_design.graph_sha256, screens,
    ...webInteractionReceipt(figma, plan) };
}

function webInteractionReceipt(figma, plan) {
  const interaction = webInteraction(plan.web_design);
  return interaction ? {[interaction.kind]: webInteractionRead(figma, plan)} : {};
}

async function webApply(figma, plan) {
  webValidate(plan);
  nativeEditScope(figma, plan);
  const page = figma.currentPage;
  const receipts = [];
  const created = new Set();
  const baselines = new Map();
  const imageMains = new Map();
  let synchronousFailure = true;
  let totalPreviewBytes = 0;
  let interactionReadback = null;
  let stage = "preparing the screen";
  try {
    const existingByScreen = new Map();
    for (const screen of plan.web_design.screens) {
      const stable = `${plan.web_design.graph_id}/${screen.id}`;
      const existing = page.children.find(node => node.getPluginData(WEB_DESIGN_KEY) === stable);
      if (existing) {
        if (existing.getPluginData(WEB_DESIGN_HASH) !== plan.web_design.graph_sha256
            || !webSceneMatches(existing)) {
          throw Error(`Owned frame ${screen.id} changed; preserving its current editable scene`);
        }
        existingByScreen.set(screen.id, { id: existing.id, scene: webSceneHash(existing) });
        await webVerifyInstanceMains(figma, plan, existing);
        try { await webVerifyScreenTypography(figma, plan, existing, screen); }
        catch (error) {
          throw Error(`Owned frame ${screen.id} text style differs from the canonical graph; preserving it. Use a new graph ID to create a corrected frame. ${String(error.message || error)}`);
        }
      }
    }
    const newScreens = plan.web_design.screens.filter(screen => !existingByScreen.has(screen.id));
    const [fonts, images, videos] = await Promise.all([
      webResolveFonts(figma, newScreens),
      webResolveImages(figma, plan, newScreens),
      webResolveVideos(figma, plan, newScreens),
    ]);
    nativeEditScope(figma, plan);
    for (const screen of plan.web_design.screens) {
      const stable = `${plan.web_design.graph_id}/${screen.id}`;
      const existing = page.children.find(node => node.getPluginData(WEB_DESIGN_KEY) === stable);
      const before = existingByScreen.get(screen.id);
      if ((before?.id || null) !== (existing?.id || null)
          || (existing && (existing.getPluginData(WEB_DESIGN_HASH) !== plan.web_design.graph_sha256
            || !webSceneMatches(existing) || webSceneHash(existing) !== before.scene))) {
        throw Error(`Owned frame ${screen.id} changed during font preparation; preserving its current scene`);
      }
      if (existing) {
        await webVerifyInstanceMains(figma, plan, existing);
        try { await webVerifyScreenTypography(figma, plan, existing, screen); }
        catch (error) {
          throw Error(`Owned frame ${screen.id} text style differs from the canonical graph; preserving it. Use a new graph ID to create a corrected frame. ${String(error.message || error)}`);
        }
      }
    }
    for (const screen of plan.web_design.screens) {
      const stable = `${plan.web_design.graph_id}/${screen.id}`;
      const existing = page.children.find(node => node.getPluginData(WEB_DESIGN_KEY) === stable);
      if (existing) {
        receipts.push({
          screen_id: screen.id,
          frame_id: existing.id,
          reused: true,
          editable: true,
          editable_node_count: existing.findAll(node => ['TEXT', 'RECTANGLE', 'FRAME', 'INSTANCE', 'COMPONENT'].includes(node.type)).length,
          fallbacks: [],
          unsupported: [],
          gradients: [],
          viewport: { width: existing.width, height: existing.height },
        });
        continue;
      }
      const rightEdge = page.children.reduce((max, node) => {
        const bounds = node.absoluteBoundingBox;
        return Math.max(max, bounds ? bounds.x + bounds.width : node.x + node.width);
      }, 0);
      const x = rightEdge > 0 ? rightEdge + 160 : 0;
      stage = "creating " + screen.id;
      receipts.push(webCreateScreen(figma, screen, plan.web_design, created, baselines, fonts, x, images, videos, imageMains));
    }
    synchronousFailure = false;
    const receipt = {schema:'figma-flow-web-design-receipt-v1',graph_id:plan.web_design.graph_id,
      graph_sha256:plan.web_design.graph_sha256,screens:receipts};
    stage = "linking prototype states";
    interactionReadback = await webInteractionApply(figma, plan, new Set(receipts.filter(s => !s.reused).map(s => s.frame_id)));
    stage = "reading native nodes";
    const readback = await webBounded(nativeEditDiscovery(figma, plan), 30_000, 'Timed out during actual native discovery');
    nativeEditScope(figma, plan);
    for (const screen of receipts) {
      const frame = page.children.find(node => node.id === screen.frame_id);
      if (!frame || frame.type !== 'FRAME' || frame.getPluginData(WEB_DESIGN_KEY) !== `${plan.web_design.graph_id}/${screen.screen_id}`
          || frame.getPluginData(WEB_DESIGN_HASH) !== plan.web_design.graph_sha256
          || !webSceneMatches(frame)) {
        throw Error(`Actual editable frame readback failed for ${screen.screen_id}`);
      }
      await webVerifyScreenTypography(figma, plan,
        frame, plan.web_design.screens.find(item => item.id === screen.screen_id));
      screen.editable_node_count = frame.findAll(node => ['TEXT', 'RECTANGLE', 'FRAME', 'INSTANCE', 'COMPONENT'].includes(node.type)).length;
      if (screen.editable_node_count === 0) throw Error(`No editable native descendants in ${screen.screen_id}`);
      screen.component_mains = await webVerifyInstanceMains(figma, plan, frame);
      const coverage = webCoverage(frame, plan.web_design.screens.find(item => item.id === screen.screen_id));
      if (coverage) screen.coverage = coverage;
      for (const gradient of screen.gradients) {
        const matches = frame.findAll(node => node.getPluginData(WEB_ELEMENT_ID) === gradient.element_id);
        if (matches.length !== 1 || !matches[0].fills?.some(fill => fill.type === 'GRADIENT_RADIAL' && fill.gradientStops?.length === gradient.stop_count)) {
          throw Error(`Actual radial gradient paint readback failed for ${gradient.element_id}`);
        }
      }
      if (plan.web_design.preview_width) {
        const requestedWidth = plan.web_design.preview_width;
        const maxPixels = 5_000_000;
        const scale = Math.min(requestedWidth / frame.width, Math.sqrt(maxPixels / (frame.width * frame.height)));
        const sourceScreen = plan.web_design.screens.find(item => item.id === screen.screen_id);
        const bytes = await webExportPreview(frame, scale, webPreviewNeedsWarmup(sourceScreen, screen, videos));
        totalPreviewBytes += bytes.length;
        if (bytes.length > 8_000_000 || totalPreviewBytes > 8_000_000) throw Error(`Previews exceed the private 8 MB total limit at ${screen.screen_id}`);
        screen.preview = {
          mimeType: 'image/png',
          width: Math.round(frame.width * scale),
          height: Math.round(frame.height * scale),
          data: figma.base64Encode(bytes),
        };
      }
    }
    nativeEditScope(figma, plan);
    for (const screen of receipts) {
      const frame = page.children.find(node => node.id === screen.frame_id);
      if (!frame || !webSceneMatches(frame)) throw Error(`Frame changed during preview export: ${screen.screen_id}`);
    }
    return { receipt: {...receipt, ...(interactionReadback ? webInteractionReceipt(figma, plan) : {})}, readback };
  } catch (error) {
    if (webInteraction(plan.web_design)) error = Error(stage + ": " + String(error.message || error));
    error.webDesignRollbackConflicts = webRollback(created, baselines, synchronousFailure);
    error.rollback_conflicts = error.webDesignRollbackConflicts.map(id => ({ node_id: id, reason: 'Changed after creation; preserved during rollback' }));
    throw error;
  }
}
