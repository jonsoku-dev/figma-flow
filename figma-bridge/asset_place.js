/* Signed asset actions use only the opened Figma Design file and page. */
const ASSET_PLACE_LIMITS = typeof ASSET_EXCHANGE_LIMITS !== 'undefined'
  ? ASSET_EXCHANGE_LIMITS.place : require('../library/runtime-limits.json').assetExchange.place;
const ASSET_PLACE_GEOMETRY = [
  'x', 'y', 'width', 'height', 'rotation', 'relativeTransform', 'absoluteTransform',
  'layoutMode', 'layoutPositioning', 'layoutSizingHorizontal', 'layoutSizingVertical',
  'layoutAlign', 'layoutGrow', 'constraints', 'clipsContent', 'locked', 'visible',
  'limitViolations', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
  'primaryAxisAlignItems', 'counterAxisAlignItems', 'primaryAxisSizingMode', 'counterAxisSizingMode',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'itemSpacing', 'counterAxisSpacing',
];
const ASSET_PLACE_COMPONENT = {component: 'COMPONENT', component_set: 'COMPONENT_SET'};
const ASSET_PLACE_RASTER = ['png', 'jpeg'];
const ASSET_PLACE_SVG_OWNER = 'figmaFlowAssetPlaceSvg';
const ASSET_PLACE_OUTER_LAYOUT = [
  'name', 'x', 'y', 'width', 'height', 'rotation', 'relativeTransform', 'absoluteTransform',
  'layoutPositioning', 'layoutSizingHorizontal', 'layoutSizingVertical', 'layoutAlign',
  'layoutGrow', 'constraints', 'visible', 'locked',
];

function assetPlaceScope(figma, plan) {
  if (figma.fileKey !== plan.file_key || figma.currentPage?.id !== plan.page_id) {
    throw Error('Open the signed Figma file and page before running the asset operation');
  }
}

function assetPlaceCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

function assetPlaceEqual(left, right) {
  if (typeof left === 'number' && typeof right === 'number') {
    return Math.abs(left - right) < 0.0001;
  }
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return left === right;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length
    && keys.every(key => Object.prototype.hasOwnProperty.call(right, key) && assetPlaceEqual(left[key], right[key]));
}

function assetPlaceGeometry(node) {
  const result = {id: node.id, name: node.name, type: node.type, parent_id: node.parent?.id ?? null};
  for (const field of ASSET_PLACE_GEOMETRY) {
    const value = node[field];
    if (value !== undefined && typeof value !== 'symbol') result[field] = assetPlaceCopy(value);
  }
  return result;
}

function assetPlaceLink(plan, node) {
  return 'https://www.figma.com/design/' + plan.file_key + '?node-id=' + encodeURIComponent(node.id.replace(/:/g, '-'));
}

function assetPlacePage(node) {
  let current = node;
  while (current && current.type !== 'PAGE') current = current.parent;
  return current;
}

function assetPlaceParent(figma, plan, parent) {
  assetPlaceScope(figma, plan);
  if (!parent || parent.removed || !['FRAME', 'SLOT'].includes(parent.type)
      || assetPlacePage(parent) !== figma.currentPage) {
    throw Error('Select a frame or native slot on the signed page');
  }
  for (let node = parent; node?.type !== 'PAGE'; node = node.parent) {
    if (['COMPONENT', 'COMPONENT_SET'].includes(node.type) || (node.type === 'INSTANCE' && parent.type !== 'SLOT')) {
      throw Error('Use a frame outside component definitions and instances, or an explicit native instance slot');
    }
    if (node.locked) throw Error('Unlock the frame or slot ancestry before asset placement');
  }
}

function assetPlaceSnapshot(parent, target, exclude) {
  const children = parent.children.filter(child => child.id !== exclude?.id);
  if (children.length > 128) throw Error('Select a frame or slot with at most 128 direct children');
  if (target && (target.removed || target.parent !== parent)) throw Error('The target must be a direct child of the pinned frame or slot');
  return {
    parent: assetPlaceGeometry(parent),
    children: children.map(assetPlaceGeometry),
    target: target ? {
      ...assetPlaceGeometry(target),
      fills: !('fills' in target) || typeof target.fills === 'symbol' ? null : assetPlaceCopy(target.fills),
      fill_style_id: typeof target.fillStyleId === 'string' ? target.fillStyleId : null,
      bound_fills: assetPlaceCopy(target.boundVariables?.fills ?? []),
    } : null,
  };
}

function assetPlaceSvgOwner(node) {
  const marker = node.getPluginData?.(ASSET_PLACE_SVG_OWNER);
  if (!marker) return null;
  const owned = JSON.parse(marker);
  if (node.children?.length !== 1 || node.children[0].id !== owned.child_id || node.layoutMode !== 'NONE') {
    throw Error('The owned SVG frame changed structure. Select a frame with only its recorded editable SVG');
  }
  return {...owned, child: node.children[0]};
}

async function assetPlaceSvgSnapshot(node) {
  const svg = await node.exportAsync({format: 'SVG_STRING'});
  if (typeof svg !== 'string' || svg.length > ASSET_PLACE_LIMITS.maxComparableSvgChars) {
    throw Error('Editable SVG exceeds the bounded native comparison size');
  }
  return {geometry: assetPlaceGeometry(node), svg};
}

function assetPlaceLayerOverrides(instance) {
  const rows = instance.overrides ?? [];
  if (rows.length > 64) throw Error('Instance has too many native overrides to compare safely');
  const ids = new Set(rows.map(row => row.id));
  const nodes = new Map([instance, ...instance.findAll(node => ids.has(node.id))].map(node => [node.id, node]));
  return rows.flatMap(row => {
    const node = nodes.get(row.id);
    if (!node) throw Error('An existing override layer is unavailable');
    const path = [];
    for (let layer = node; layer.id !== instance.id; layer = layer.parent) {
      const peers = layer.parent.children.filter(peer => peer.type === layer.type && peer.name === layer.name);
      if (peers.length !== 1) throw Error('Rename ambiguous override layers before swapping this instance');
      path.unshift({name: layer.name, type: layer.type});
    }
    return row.overriddenFields.flatMap(field => {
      if (node === instance && (field === 'componentProperties' || ASSET_PLACE_OUTER_LAYOUT.includes(field))) return [];
      const value = node[field];
      if (['parent', 'children', 'pluginData', 'mainComponent'].includes(field)
          || value === undefined || typeof value === 'symbol' || typeof value === 'function') {
        throw Error('Native override cannot be compared safely: ' + field);
      }
      return [{path, field, value: assetPlaceCopy(value)}];
    });
  }).sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
}

async function assetPlaceBefore(figma, plan, parent, target) {
  let extra = {};
  if (target?.type === 'INSTANCE') {
    const main = await target.getMainComponentAsync();
    if (!main) throw Error('Current instance main component is unavailable');
    extra = {instance: {main: assetPlaceVariant(main), properties: assetPlaceCopy(target.componentProperties),
      overrides: assetPlaceLayerOverrides(target)}};
  } else if (target?.type === 'FRAME') {
    const owned = assetPlaceSvgOwner(target);
    if (owned) extra = {svg_asset: {sha256: owned.sha256, ...await assetPlaceSvgSnapshot(owned.child)}};
  }
  assetPlaceParent(figma, plan, parent);
  const snapshot = assetPlaceSnapshot(parent, target);
  if (target) Object.assign(snapshot.target, extra);
  return snapshot;
}

function assetPlaceLocal(page, kind, key) {
  return page.findOne(node => node.type === ASSET_PLACE_COMPONENT[kind] && node.key === key && !node.remote);
}

function assetPlaceVariant(node) {
  return {
    key: node.key,
    name: node.name,
    variant_properties: assetPlaceCopy(node.variantProperties ?? {}),
    fingerprint: {width: node.width, height: node.height, variant_properties: assetPlaceCopy(node.variantProperties ?? {})},
  };
}

async function assetPlaceComponentReceipt(figma, plan, node, imported = false) {
  const kind = node.type === 'COMPONENT_SET' ? 'component_set' : 'component';
  const local = !node.remote && assetPlacePage(node) === figma.currentPage;
  let publishStatus = null;
  if (local && typeof node.getPublishStatusAsync === 'function') {
    try { publishStatus = await node.getPublishStatusAsync(); } catch (_) { /* Key and local identity remain observable. */ }
  }
  assetPlaceScope(figma, plan);
  if (node.removed || (local && assetPlacePage(node) !== figma.currentPage)) {
    throw Error('The component moved during the native lookup');
  }
  return {
    kind, key: node.key, name: node.name,
    library: local ? 'current-file' : null,
    library_scope: local ? 'local' : 'published',
    publish_status: publishStatus,
    node_id: node.id,
    url: local ? assetPlaceLink(plan, node) : null,
    imported,
    ...(kind === 'component_set' ? {
      variants: node.children.slice(0, 128).map(assetPlaceVariant),
      variants_truncated: node.children.length > 128,
    } : {variant_properties: assetPlaceCopy(node.variantProperties ?? {}), fingerprint: assetPlaceVariant(node).fingerprint}),
  };
}

async function assetPlaceImport(figma, plan, kind, key) {
  assetPlaceScope(figma, plan);
  const method = kind === 'component_set' ? 'importComponentSetByKeyAsync' : 'importComponentByKeyAsync';
  let node;
  try {
    node = await figma[method](key);
    if (!node) throw Error('No native asset returned');
  } catch (_) {
    throw Error('Published asset unavailable. Check its kind and key, publish it, and verify library access and activation in Figma');
  }
  assetPlaceScope(figma, plan);
  if (node?.type !== ASSET_PLACE_COMPONENT[kind] || node.key !== key) {
    throw Error('Native import did not return the signed asset kind and key');
  }
  return node;
}

async function assetPlaceFind(figma, plan, item, operation) {
  const page = figma.currentPage;
  if (item.name) {
    const matches = page.findAll(node => ['COMPONENT', 'COMPONENT_SET'].includes(node.type)
      && !node.remote && node.name.toLowerCase().includes(item.name.toLowerCase()));
    const sources = [];
    for (const node of matches.slice(0, 32)) sources.push(await assetPlaceComponentReceipt(figma, plan, node));
    return {sources, truncated: matches.length > 32};
  }
  if (item.file_key) {
    if (item.file_key !== plan.file_key) {
      throw Error('Open the linked source file and page, then prepare a find request scoped to that file to read its component key');
    }
    const node = await figma.getNodeByIdAsync(item.node_id);
    assetPlaceScope(figma, plan);
    if (!node || node.remote || !['COMPONENT', 'COMPONENT_SET'].includes(node.type) || assetPlacePage(node) !== page) {
      throw Error('Open the linked page and use a local main component or component set link');
    }
    return {node_id: node.id, sources: [await assetPlaceComponentReceipt(figma, plan, node)]};
  }
  let found = assetPlaceLocal(page, item.kind, item.key);
  let imported = false;
  if (!found && operation === 'read') {
    const instances = page.findAll(node => node.type === 'INSTANCE');
    for (const instance of instances.slice(0, 128)) {
      const main = await instance.getMainComponentAsync();
      assetPlaceScope(figma, plan);
      const candidate = item.kind === 'component_set' ? main?.parent : main;
      if (candidate?.type === ASSET_PLACE_COMPONENT[item.kind] && candidate.key === item.key
          && (candidate.remote || assetPlacePage(candidate) === page)) {
        found = candidate;
        break;
      }
    }
    if (!found) {
      throw Error('No matching asset is observable on this page. Explicitly apply this key lookup to import the published asset into the file');
    }
  } else if (!found) {
    found = await assetPlaceImport(figma, plan, item.kind, item.key);
    imported = true;
  }
  const observed = await assetPlaceComponentReceipt(figma, plan, found, imported);
  return {node_id: found.id, sources: [{...observed, ...assetPlaceLibraryLabel(item)}]};
}

function assetPlaceLibraryLabel(source) {
  return source.library ? {requested_library: source.library, library_name_verified: false} : {};
}

async function assetPlaceMain(figma, plan, source) {
  let root = source.node_id
    ? await figma.getNodeByIdAsync(source.node_id)
    : assetPlaceLocal(figma.currentPage, source.kind, source.key);
  assetPlaceScope(figma, plan);
  const imported = !root && !source.node_id;
  if (imported) root = await assetPlaceImport(figma, plan, source.kind, source.key);
  if (!root || root.removed || root.type !== ASSET_PLACE_COMPONENT[source.kind]
      || (source.node_id && (root.remote || assetPlacePage(root) !== figma.currentPage))
      || root.name !== source.name || root.key !== source.key) {
    throw Error('Component source differs from its observed kind, name, key or local page');
  }
  const main = source.kind === 'component_set'
    ? root.children.find(node => node.type === 'COMPONENT' && node.key === source.variant_key)
    : root;
  if (!main) throw Error('The signed variant key is absent from the observed set');
  return {root, main, imported};
}

function assetPlaceAssertSource(source, {root, main}) {
  if (root.removed || main.removed || root.key !== source.key || root.name !== source.name
      || (source.kind === 'component_set' && (main.parent?.id !== root.id || main.key !== source.variant_key))
      || !assetPlaceEqual(source.fingerprint, assetPlaceVariant(main).fingerprint)) {
    throw Error('Component identity, dimensions or variant properties differ from the signed source getter');
  }
}

function assetPlaceOverrides(instance, requested) {
  for (const [key, value] of Object.entries(requested)) {
    const property = instance.componentProperties[key];
    if (!property || (property.type !== 'TEXT' && property.type !== 'BOOLEAN')
        || typeof value !== (property.type === 'TEXT' ? 'string' : 'boolean')) {
      throw Error('Use exact native TEXT or BOOLEAN override names. Select variants by their variant key');
    }
  }
  instance.setProperties(requested);
  for (const [key, value] of Object.entries(requested)) {
    if (instance.componentProperties[key]?.value !== value) throw Error('Native component override getter differs from the requested value');
  }
}

function assetPlacePaint(hash, crop, old) {
  const paint = old ? {...old, imageHash: hash} : {type: 'IMAGE', imageHash: hash, scaleMode: 'FILL'};
  if (crop) {
    delete paint.scalingFactor;
    delete paint.rotation;
    paint.scaleMode = 'CROP';
    paint.imageTransform = crop;
  }
  return paint;
}

function assetPlaceCheckPaint(node, expected) {
  const actual = node.fills;
  if (!Array.isArray(actual) || actual.length !== 1
      || !Object.keys(expected).every(key => assetPlaceEqual(expected[key], actual[0][key]))) {
    throw Error('Native image fill getter differs from the signed raster or crop');
  }
}

function assetPlaceCheckLayout(parent, target, before, inserted) {
  const after = assetPlaceSnapshot(parent, target, inserted);
  const {limitViolations: oldLimits = [], ...oldParent} = before.parent;
  const {limitViolations: newLimits = [], ...newParent} = after.parent;
  if (!assetPlaceEqual(newParent, oldParent) || !assetPlaceEqual(after.children, before.children)
      || newLimits.some(limit => !oldLimits.includes(limit))) {
    throw Error('Placement changed existing layout, sibling order, or slot limits');
  }
}

function assetPlaceSetOuterLayout(node, expected) {
  for (const field of ['layoutPositioning', 'layoutAlign', 'layoutGrow', 'constraints', 'name', 'visible']) {
    if (field in expected && !assetPlaceEqual(node[field], expected[field])) node[field] = expected[field];
  }
  if (!assetPlaceEqual(node.width, expected.width) || !assetPlaceEqual(node.height, expected.height)) {
    node.resize(expected.width, expected.height);
  }
  for (const field of ['layoutSizingHorizontal', 'layoutSizingVertical']) {
    if (field in expected && node[field] !== expected[field]) node[field] = expected[field];
  }
  if (expected.relativeTransform && !assetPlaceEqual(node.relativeTransform, expected.relativeTransform)) {
    node.relativeTransform = expected.relativeTransform;
  } else {
    for (const field of ['x', 'y', 'rotation']) {
      if (field in expected && !assetPlaceEqual(node[field], expected[field])) node[field] = expected[field];
    }
  }
}

function assetPlaceCarryProperties(node, original, originalMain, requested) {
  const current = node.componentProperties;
  const definitions = originalMain.parent?.type === 'COMPONENT_SET'
    ? originalMain.parent.componentPropertyDefinitions : originalMain.componentPropertyDefinitions;
  const updates = Object.entries(requested);
  for (const [key, property] of Object.entries(original)) {
    if (property.type === 'VARIANT' || property.type === 'SLOT') continue;
    if (definitions?.[key] && assetPlaceEqual(definitions[key].defaultValue, property.value) && !property.boundVariables) continue;
    const equivalent = Object.keys(current).filter(name => current[name].type === property.type
      && name.split('#')[0] === key.split('#')[0]);
    const mapped = current[key]?.type === property.type ? key : equivalent.length === 1 ? equivalent[0] : null;
    if (!mapped) throw Error('Swap would drop existing component override: ' + key);
    if (Object.prototype.hasOwnProperty.call(requested, mapped)) continue;
    if (!assetPlaceEqual(current[mapped].boundVariables, property.boundVariables)) {
      throw Error('Swap would change a component override variable binding: ' + key);
    }
    if (!assetPlaceEqual(current[mapped].value, property.value)) updates.push([mapped, property.value]);
  }
  if (updates.length) assetPlaceOverrides(node, Object.fromEntries(updates));
}

async function assetPlaceVerifySwap(figma, plan, node, expectedMain, overrides) {
  const observed = await node.getMainComponentAsync();
  assetPlaceScope(figma, plan);
  if (observed?.key !== expectedMain.key) throw Error('Native swap getter returned a different main component');
  const actual = assetPlaceLayerOverrides(node);
  if (overrides.some(row => !actual.some(candidate => assetPlaceEqual(row, candidate)))) {
    throw Error('Swap would change one or more existing direct layer overrides');
  }
  return observed;
}

async function assetPlaceSwap(figma, plan, item, parent, target, before, component) {
  const original = before.target.instance;
  if (Object.values(original.properties).some(property => property.type === 'SLOT')) {
    throw Error('Instance swap cannot verify preservation of native slot contents');
  }
  const oldMain = await target.getMainComponentAsync();
  assetPlaceParent(figma, plan, parent);
  if (oldMain?.key !== original.main.key) throw Error('Current instance main changed before swap');
  const requested = item.properties ?? {};
  const change = node => {
    node.swapComponent(component.main);
    assetPlaceCarryProperties(node, original.properties, oldMain, requested);
  };
  const restore = node => {
    node.swapComponent(oldMain);
    const overrides = Object.fromEntries(Object.entries(original.properties)
      .filter(([key, property]) => ['TEXT', 'BOOLEAN'].includes(property.type)
        && !property.boundVariables && !assetPlaceEqual(node.componentProperties[key]?.value, property.value))
      .map(([key, property]) => [key, property.value]));
    if (Object.keys(overrides).length) assetPlaceOverrides(node, overrides);
  };

  const probe = target.clone();
  try {
    change(probe);
    await assetPlaceVerifySwap(figma, plan, probe, component.main, original.overrides);
    restore(probe);
    await assetPlaceVerifySwap(figma, plan, probe, oldMain, original.overrides);
    if (!assetPlaceEqual(probe.componentProperties, original.properties)) throw Error('Native swap could not be reversed on the trial instance');
  } finally {
    probe.remove();
  }

  if (!assetPlaceEqual(before, await assetPlaceBefore(figma, plan, parent, target))) {
    throw Error('The instance or its parent changed during swap verification');
  }
  assetPlaceAssertSource(item.source, component);
  try {
    change(target);
    assetPlaceSetOuterLayout(target, before.target);
    const observed = await assetPlaceVerifySwap(figma, plan, target, component.main, original.overrides);
    assetPlaceParent(figma, plan, parent);
    const after = assetPlaceSnapshot(parent, target);
    const index = before.children.findIndex(child => child.id === target.id);
    if (after.children[index]?.id !== target.id
        || !assetPlaceEqual(after.parent, before.parent)
        || !assetPlaceEqual(after.children.filter(child => child.id !== target.id), before.children.filter(child => child.id !== target.id))
        || !ASSET_PLACE_OUTER_LAYOUT.every(field => assetPlaceEqual(after.target[field], before.target[field]))) {
      throw Error('Native swap changed instance identity, layout or sibling order');
    }
    return {observed, target: after.target};
  } catch (error) {
    try {
      assetPlaceParent(figma, plan, parent);
      if (target.removed || target.parent?.id !== parent.id) throw Error('Instance moved during swap');
      restore(target);
      assetPlaceSetOuterLayout(target, before.target);
      if (!assetPlaceEqual(before, await assetPlaceBefore(figma, plan, parent, target))) throw Error('Restored getters differ');
    } catch (_) {
      throw Error(String(error.message || error) + '. Swap cleanup could not be verified; inspect the signed instance');
    }
    throw error;
  }
}

function assetPlaceEditableSvg(figma, source, width, height) {
  const bytes = figma.base64Decode(source.bytes_base64);
  const svg = decodeURIComponent(Array.from(bytes, byte => '%' + byte.toString(16).padStart(2, '0')).join(''));
  const node = figma.createNodeFromSvg(svg);
  try {
    const factor = width / node.width;
    if (factor < 0.01 || !assetPlaceEqual(height, node.height * factor)) {
      throw Error('Editable SVG placement needs proportional dimensions and a supported scale');
    }
    if (!assetPlaceEqual(factor, 1)) node.rescale(factor);
    if (!assetPlaceEqual(width, node.width) || !assetPlaceEqual(height, node.height)) throw Error('Native SVG dimensions differ');
    return node;
  } catch (error) {
    node.remove();
    throw error;
  }
}

async function assetPlaceApply(figma, plan, item, parent, target, before, setStage) {
  let created;
  let previousFills;
  let image;
  let component;
  const raster = ASSET_PLACE_RASTER.includes(item.source.kind);
  const svg = item.source.kind === 'svg';
  const local = raster || svg;
  const autoLayout = parent.layoutMode && parent.layoutMode !== 'NONE';
  try {
    if (target?.locked) throw Error('Unlock the signed replacement target');
    if (target && raster) {
      if (!['RECTANGLE', 'FRAME'].includes(target.type)
          || before.target.svg_asset
          || before.target?.fill_style_id !== '' || before.target?.bound_fills.length
          || !Array.isArray(before.target.fills)
          || (before.target.fills.length !== 0
            && (before.target.fills.length !== 1 || before.target.fills[0].type !== 'IMAGE'))) {
        throw Error('Replacement needs an unlocked rectangle or frame with no fill or one unbound image fill');
      }
    } else if (target && svg && !before.target.svg_asset) {
      throw Error('SVG replacement needs a previously placed editable SVG frame with its owned child');
    } else if (target && !local && (target.type !== 'INSTANCE' || !before.target.instance)) {
      throw Error('Component replacement needs a pinned native instance');
    } else if (!target && parent.layoutMode === 'GRID') {
      throw Error('Use a free-positioned frame or flex auto-layout slot for explicit coordinates');
    }
    setStage('source');
    if (raster) image = figma.createImage(figma.base64Decode(item.source.bytes_base64));
    if (!local) component = await assetPlaceMain(figma, plan, item.source);
    if (!assetPlaceEqual(before, await assetPlaceBefore(figma, plan, parent, target))) {
      throw Error('Pinned layout or target changed while resolving the source');
    }
    if (component) assetPlaceAssertSource(item.source, component);

    setStage('write');
    if (target && component) {
      const swapped = await assetPlaceSwap(figma, plan, item, parent, target, before, component);
      return {node_id: target.id, url: assetPlaceLink(plan, target), observed: swapped.target,
        source: assetPlaceComponentSource(item, target, component, swapped.observed)};
    }
    if (target && svg) {
      const owned = assetPlaceSvgOwner(target);
      created = assetPlaceEditableSvg(figma, item.source, target.width, target.height);
      created.x = 0;
      created.y = 0;
      const replacement = await assetPlaceSvgSnapshot(created);
      if (!assetPlaceEqual(before, await assetPlaceBefore(figma, plan, parent, target))) {
        throw Error('The SVG changed while preparing its replacement');
      }
      target.appendChild(created);
      created.x = 0;
      created.y = 0;
      setStage('verify');
      assetPlaceCheckLayout(parent, target, before);
      const observed = {...assetPlaceSnapshot(parent, target).target,
        svg_asset: {sha256: item.source.sha256, ...replacement, geometry: assetPlaceGeometry(created)}};
      const result = {node_id: target.id, url: assetPlaceLink(plan, target), observed,
        source: {kind: 'svg', sha256: item.source.sha256, child_id: created.id}};
      target.setPluginData(ASSET_PLACE_SVG_OWNER, JSON.stringify({sha256: item.source.sha256, child_id: created.id}));
      try {
        owned.child.remove();
      } catch (error) {
        target.setPluginData(ASSET_PLACE_SVG_OWNER, JSON.stringify({sha256: owned.sha256, child_id: owned.child.id}));
        throw error;
      }
      return result;
    }
    if (target) {
      previousFills = before.target.fills;
      const paint = assetPlacePaint(image.hash, item.crop, previousFills[0]);
      target.fills = [paint];
      assetPlaceCheckPaint(target, paint);
    } else {
      if (component) {
        created = component.main.createInstance();
        if (Object.keys(item.properties ?? {}).length) assetPlaceOverrides(created, item.properties);
      } else if (raster) {
        created = figma.createRectangle();
        const paint = assetPlacePaint(image.hash, item.crop);
        created.fills = [paint];
        assetPlaceCheckPaint(created, paint);
      } else {
        created = figma.createFrame();
        created.fills = [];
        created.clipsContent = false;
        const child = assetPlaceEditableSvg(figma, item.source, item.position.width, item.position.height);
        try {
          created.appendChild(child);
          child.x = 0;
          child.y = 0;
          created.setPluginData(ASSET_PLACE_SVG_OWNER, JSON.stringify({sha256: item.source.sha256, child_id: child.id}));
        } catch (error) {
          child.remove();
          throw error;
        }
      }
      created.name = item.source.name ?? item.id;
      parent.appendChild(created);
      if (autoLayout) created.layoutPositioning = 'ABSOLUTE';
      const {x, y, width, height} = item.position;
      created.resizeWithoutConstraints(width, height);
      created.x = x;
      created.y = y;
    }

    setStage('verify');
    const node = target ?? created;
    const observedMain = component ? await node.getMainComponentAsync() : null;
    assetPlaceParent(figma, plan, parent);
    if (node.removed || node.parent !== parent) throw Error('The placed node did not remain in the signed parent');
    if (component && observedMain?.key !== component.main.key) throw Error('Native instance points to a different main component');
    if (created && (!Object.keys(item.position).every(key => assetPlaceEqual(created[key], item.position[key]))
        || (autoLayout && created.layoutPositioning !== 'ABSOLUTE'))) {
      throw Error('Native placement getters differ from the signed parent-relative geometry');
    }
    assetPlaceCheckLayout(parent, target, before, created);
    if (target) {
      const after = assetPlaceSnapshot(parent, target).target;
      if (!assetPlaceEqual({...after, fills: previousFills}, before.target)) {
        throw Error('Raster replacement changed a non-fill property');
      }
    }
    const observed = svg ? (await assetPlaceBefore(figma, plan, parent, node)).target : assetPlaceSnapshot(parent, node).target;
    assetPlaceCheckLayout(parent, target, before, created);
    const ownedSvg = svg ? assetPlaceSvgOwner(node) : null;
    return {
      node_id: node.id,
      url: assetPlaceLink(plan, node),
      observed,
      source: component ? assetPlaceComponentSource(item, node, component, observedMain) : {
        kind: item.source.kind, sha256: item.source.sha256,
        ...(raster ? {image_hash: image.hash} : {child_id: ownedSvg.child.id}),
      },
    };
  } catch (error) {
    try {
      if (created && !created.removed) created.remove();
      if (previousFills) target.fills = previousFills;
    } catch (_) {
      throw Error(String(error.message || error) + '. Placement cleanup failed; inspect the signed target');
    }
    throw error;
  }
}

function assetPlaceComponentSource(item, node, component, main) {
  return {
    kind: item.source.kind, key: component.root.key, name: component.root.name,
    imported: component.imported, main: assetPlaceVariant(main),
    properties: assetPlaceCopy(node.componentProperties),
    overrides: assetPlaceCopy(node.overrides ?? []),
    ...assetPlaceLibraryLabel(item.source),
  };
}

async function assetPlace(figma, plan, operation) {
  assetPlaceScope(figma, plan);
  const {mode, items} = plan.asset_exchange;
  if (!['place', 'find'].includes(mode) || !['read', 'apply'].includes(operation)
      || !Array.isArray(items) || items.length < 1 || items.length > ASSET_PLACE_LIMITS.maxItems) {
    throw Error('Expected a bounded signed asset find or place operation');
  }
  const results = [];
  const parents = new Map();
  for (const item of items) {
    let stage = mode === 'find' ? 'find' : 'read';
    try {
      let result;
      if (mode === 'find') {
        assetPlaceScope(figma, plan);
        result = await assetPlaceFind(figma, plan, item, operation);
      } else {
        const parent = await figma.getNodeByIdAsync(item.parent_id);
        const target = item.target_id ? await figma.getNodeByIdAsync(item.target_id) : null;
        assetPlaceParent(figma, plan, parent);
        if (item.target_id && !target) throw Error('The pinned replacement target is unavailable');
        const before = await assetPlaceBefore(figma, plan, parent, target);
        if (operation === 'read') {
          result = {node_id: target?.id ?? parent.id, url: assetPlaceLink(plan, target ?? parent), before};
        } else {
          stage = 'preflight';
          if (!item.before || !item.source) throw Error('Read-only inspection item. Prepare a new signed request with source and before');
          const {target: currentTarget, ...currentParent} = before;
          const expected = parents.get(parent.id) ?? {initial: currentParent, current: currentParent};
          const {target: signedTarget, ...signedParent} = item.before;
          if (!assetPlaceEqual(signedParent, expected.initial) || !assetPlaceEqual(currentParent, expected.current)
              || !assetPlaceEqual(signedTarget, currentTarget)) throw Error('Pinned layout or target changed since the signed read');
          result = await assetPlaceApply(figma, plan, item, parent, target, before, value => { stage = value; });
          const {target: _, ...current} = assetPlaceSnapshot(parent, null);
          parents.set(parent.id, {initial: expected.initial, current});
          stage = 'placed';
        }
      }
      results.push({id: item.id, status: 'ok', node_id: null, stage, ...result});
    } catch (error) {
      results.push({id: item.id, status: 'error', node_id: item.target_id ?? item.parent_id ?? item.node_id ?? null,
        stage, error: String(error.message || error)});
    }
  }
  assetPlaceScope(figma, plan);
  return results;
}

if (typeof module !== 'undefined') module.exports = {assetPlace};
