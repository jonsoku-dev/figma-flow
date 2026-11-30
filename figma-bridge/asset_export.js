/* Read the pinned native asset targets without editing the document. */
const ASSET_EXPORT_EXTENSIONS = new Map([
  ['SVG', ['svg']], ['PNG', ['png']], ['JPG', ['jpg', 'jpeg']], ['PDF', ['pdf']],
]);
const ASSET_EXPORT_CONSTRAINTS = ['scale', 'width', 'height'];
const ASSET_EXPORT_ITEM_BYTES = 2_000_000;
const ASSET_EXPORT_BASE64_BUDGET = 5_000_000;

function assetExportValidate(exchange) {
  const fields = ['mode', 'selection', 'items'];
  if (!exchange || Object.keys(exchange).length !== fields.length ||
      !fields.every(key => Object.prototype.hasOwnProperty.call(exchange, key)) || exchange.mode !== 'export' ||
      !['ids', 'current'].includes(exchange.selection) ||
      !Array.isArray(exchange.items) || exchange.items.length < 1 || exchange.items.length > 32) {
    throw Error('Asset export requires ids or current selection and 1 to 32 pinned items');
  }

  const filenames = new Set();
  const required = ['node_id', 'filename', 'format'];
  for (const item of exchange.items) {
    if (!item || !required.every(key => Object.prototype.hasOwnProperty.call(item, key)) ||
        Object.keys(item).some(key => !required.includes(key) && !ASSET_EXPORT_CONSTRAINTS.includes(key))) {
      throw Error('Each asset export item needs node_id, filename, and format');
    }
    const {node_id, filename, format} = item;
    if (typeof node_id !== 'string' || node_id.length > 200 || !/^I?\d+:\d+(?:;\d+:\d+)*$/.test(node_id)) {
      throw Error('Asset export requires an exact native node ID');
    }
    const extensions = ASSET_EXPORT_EXTENSIONS.get(format);
    if (!extensions) throw Error('Asset export format must be SVG, PNG, JPG, or PDF');
    if (typeof filename !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,119}$/.test(filename) ||
        !filename.includes('.') || /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(filename.split('.')[0]) ||
        !extensions.includes(filename.split('.').pop().toLowerCase()) || filenames.has(filename.toLowerCase())) {
      throw Error('Asset export requires unique portable filenames matching their formats');
    }
    filenames.add(filename.toLowerCase());

    const constraints = ASSET_EXPORT_CONSTRAINTS.filter(key => Object.prototype.hasOwnProperty.call(item, key));
    if (!constraints.length) continue;
    if (constraints.length !== 1 || !['PNG', 'JPG'].includes(format)) {
      throw Error('Only PNG and JPG accept a single scale, width, or height');
    }
    const field = constraints[0];
    const value = item[field];
    if (field === 'scale' ? !Number.isFinite(value) || value <= 0 || value > 4
                          : !Number.isInteger(value) || value < 1 || value > 4096) {
      throw Error('Asset export sizing constraint is outside supported bounds');
    }
  }
}

function assetExportTarget(node, nodeId, pageId) {
  if (!node || node.id !== nodeId || typeof node.exportAsync !== 'function') {
    throw Error('Asset target unavailable');
  }
  let owner = null;
  for (let ancestor = node; ancestor && !ancestor.removed; ancestor = ancestor.parent) {
    if (ancestor.type === 'PAGE') {
      if (ancestor !== node && ancestor.id === pageId) return owner;
      break;
    }
    if (!owner && ['COMPONENT', 'INSTANCE'].includes(ancestor.type)) owner = ancestor;
  }
  throw Error('Asset target outside the pinned page');
}

function assetExportImageRefs(root) {
  const refs = [];
  const descend = [root];
  let visited = 0;
  let complete = true;
  while (descend.length) {
    const node = descend.pop();
    visited++;
    for (const field of ['fills', 'strokes']) {
      const paints = node[field];
      if (typeof paints === 'symbol') complete = false;
      if (!Array.isArray(paints)) continue;
      for (const [index, paint] of paints.entries()) {
        if (paint.type === 'IMAGE' && typeof paint.imageHash === 'string' && paint.imageHash) {
          if (refs.length === 256) return {refs, complete: false};
          refs.push({node_id: node.id, field, index, image_hash: paint.imageHash});
        }
      }
    }
    const children = node.children || [];
    const remaining = 512 - visited - descend.length;
    if (children.length > remaining) complete = false;
    for (let index = Math.min(children.length, remaining) - 1; index >= 0; index--) {
      descend.push(children[index]);
    }
  }
  return {refs, complete};
}

function assetExportMetadata(node, owner, main, missingMain) {
  const metadata = {node_type: node.type, main_component: null, unavailable_fields: []};
  function observe(field, read) {
    try {
      const value = JSON.stringify(read());
      if (value === undefined || value.length > 8192) throw Error('Metadata unavailable or oversized');
      metadata[field] = JSON.parse(value);
    } catch (_) {
      metadata.unavailable_fields.push(field);
    }
  }
  if (missingMain) metadata.unavailable_fields.push('main_component');
  if (main) observe('main_component', () => ({id: main.id, key: main.key || null}));
  if (owner) observe('variant_properties', () => owner.variantProperties ?? main?.variantProperties ?? null);
  if (owner?.type === 'INSTANCE') observe('overrides', () => owner.overrides);
  observe('explicit_variable_modes', () => node.explicitVariableModes);
  observe('resolved_variable_modes', () => node.resolvedVariableModes);
  let imageRefsComplete = false;
  observe('image_refs', () => {
    const {refs, complete} = assetExportImageRefs(node);
    imageRefsComplete = complete;
    return refs;
  });
  metadata.image_refs_complete = imageRefsComplete && Object.prototype.hasOwnProperty.call(metadata, 'image_refs');
  return metadata;
}

async function assetExport(figma, plan) {
  const exchange = plan.asset_exchange;
  assetExportValidate(exchange);
  const pinnedIds = new Set(exchange.items.map(item => item.node_id));
  function ensureScope() {
    if (!plan.file_key || !plan.page_id || figma.fileKey !== plan.file_key || figma.currentPage?.id !== plan.page_id) {
      throw Error('Asset export file or page changed');
    }
    if (exchange.selection === 'current') {
      const selection = figma.currentPage.selection;
      if (selection.length !== pinnedIds.size || new Set(selection.map(node => node.id)).size !== pinnedIds.size ||
          selection.some(node => !pinnedIds.has(node.id))) {
        throw Error('Asset export selection differs from the pinned nodes');
      }
    }
  }

  const rows = [];
  let remaining = ASSET_EXPORT_BASE64_BUDGET;
  for (const item of exchange.items) {
    ensureScope();
    const {node_id, filename, format} = item;
    const identity = {node_id, filename, format};
    let stage = 'target';
    let reason = 'Node unavailable or outside the pinned page';
    try {
      const node = await figma.getNodeByIdAsync(node_id);
      ensureScope();
      const owner = assetExportTarget(node, node_id, plan.page_id);
      let main = owner;
      if (owner?.type === 'INSTANCE') {
        try { main = await owner.getMainComponentAsync(); }
        catch (_) { main = null; }
        ensureScope();
        if (assetExportTarget(node, node_id, plan.page_id)?.id !== owner.id) throw Error('Asset owner changed');
      }

      stage = 'metadata';
      reason = 'Native layer dimensions unavailable';
      const layer_size = {width: node.width, height: node.height};
      if (!Object.values(layer_size).every(value => Number.isFinite(value) && value >= 0)) throw Error(reason);
      const metadata = assetExportMetadata(node, owner, main, owner?.type === 'INSTANCE' && !main);
      const settings = {format, contentsOnly: true};
      if (format === 'SVG') settings.svgOutlineText = true;
      const constraint = ASSET_EXPORT_CONSTRAINTS.find(key => Object.prototype.hasOwnProperty.call(item, key));
      if (constraint) settings.constraint = {type: constraint.toUpperCase(), value: item[constraint]};

      stage = 'export';
      reason = 'Figma did not return native asset bytes';
      ensureScope();
      const bytes = await node.exportAsync(settings);
      ensureScope();
      if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) throw Error(reason);

      stage = 'target';
      reason = 'Node moved or was removed during export';
      if (assetExportTarget(node, node_id, plan.page_id)?.id !== owner?.id) throw Error(reason);

      stage = 'limit';
      reason = 'Asset exceeds the per-item or aggregate export byte limit';
      const encodedLength = Math.ceil(bytes.byteLength / 3) * 4;
      if (bytes.byteLength > ASSET_EXPORT_ITEM_BYTES || encodedLength > remaining) throw Error(reason);

      stage = 'encode';
      reason = 'Native asset could not be encoded';
      const bytes_base64 = figma.base64Encode(bytes);
      if (typeof bytes_base64 !== 'string' || bytes_base64.length !== encodedLength) throw Error(reason);
      remaining -= encodedLength;
      rows.push({...identity, status: 'ok', bytes_base64, layer_size, metadata});
    } catch (_) {
      ensureScope();
      rows.push({...identity, status: 'error', stage, reason});
    }
  }
  return rows;
}

if (typeof module !== 'undefined') module.exports = {assetExport, assetExportValidate};
