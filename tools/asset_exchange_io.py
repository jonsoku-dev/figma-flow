"""Validate native export bytes and publish files relative to opened directories."""
from contextlib import contextmanager
import ctypes
import errno
import fcntl
import math
import os
from pathlib import Path
import re
import secrets
import stat
import sys
import xml.etree.ElementTree as ET

import figma_workspace as workspace
import private_io
from asset_export import EXPORT_LIMITS
from web_design import valid_png
from web_design_media import SVG_ATTRS

MAX_ASSET_BYTES = EXPORT_LIMITS['maxItemBytes']
EXTENSIONS = {'PNG': {'.png'}, 'JPG': {'.jpg', '.jpeg'}, 'SVG': {'.svg'}, 'PDF': {'.pdf'}}
SAFE_NAME = re.compile(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,127}')
SVG_NS = '{http://www.w3.org/2000/svg}'
NUMBER = r'[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?'
LOCAL_REF = re.compile(r'url\(#([A-Za-z_][A-Za-z0-9_.-]{0,127})\)')
SVG_RESOURCE_TYPES = {'clip-path': frozenset({'clipPath'}), 'mask': frozenset({'mask'}),
                      'filter': frozenset({'filter'})}
SVG_PAINT_TYPES = frozenset({'linearGradient', 'radialGradient'})


def path_parts(value):
    if not isinstance(value, str) or len(value) > 512:
        raise ValueError('Expected a bounded project-relative path')
    parts = value.split('/')
    if any(not SAFE_NAME.fullmatch(part) for part in parts):
        raise ValueError('Expected safe relative path components without traversal')
    return parts


def check_filename(filename, format):
    if (not isinstance(filename, str) or not SAFE_NAME.fullmatch(filename) or format not in EXTENSIONS
            or Path(filename).suffix.lower() not in EXTENSIONS[format]):
        raise ValueError('Asset requires a safe basename matching its format')


def filename_format(filename):
    suffix = Path(filename).suffix.lower()
    return next((name for name, suffixes in EXTENSIONS.items() if suffix in suffixes), None)


def svg_size(data):
    text = data.decode('utf-8-sig')
    text = re.sub(r'\A<\?xml version=(?:\'1\.0\'|"1\.0")(?: encoding=(?:\'UTF-8\'|"UTF-8"))?\s*\?>',
                  '', text, count=1, flags=re.I)
    text = re.sub(r'<!--(?:[^-]|-(?!-))*-->', '', text)
    if '<!' in text or '<?' in text:
        raise ValueError('SVG declarations, processing instructions and entities are unsupported')
    try:
        root = ET.fromstring(text)
    except ET.ParseError as error:
        raise ValueError('Malformed SVG') from error
    if root.tag != SVG_NS + 'svg':
        raise ValueError('Standalone SVG root and namespace required')
    definitions = {}
    references = set()
    geometry = {'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'g'}
    resources = {'clipPath', 'mask', 'linearGradient', 'radialGradient', 'filter'}
    filter_primitives = {
        'feFlood': {'flood-opacity', 'flood-color', 'result'},
        'feBlend': {'mode', 'in', 'in2', 'result'},
        'feColorMatrix': {'type', 'values', 'in', 'result'},
        'feOffset': {'dx', 'dy', 'in', 'result'},
        'feGaussianBlur': {'stdDeviation', 'in', 'result'},
        'feComposite': {'operator', 'in', 'in2', 'k1', 'k2', 'k3', 'k4', 'result'},
    }
    parent = {child: node for node in root.iter() for child in node}
    for count, node in enumerate(root.iter(), 1):
        tag = node.tag.removeprefix(SVG_NS)
        parent_tag = parent[node].tag.removeprefix(SVG_NS) if node in parent else None
        if (count > EXPORT_LIMITS['maxSvgElements'] or node.tag != SVG_NS + tag or node.text and node.text.strip()
                or node.tail and node.tail.strip()):
            raise ValueError('SVG must contain bounded standalone vector geometry')
        if tag == 'svg':
            allowed = SVG_ATTRS[tag] | {'preserveAspectRatio', 'version'}
            valid_parent = node is root
        elif tag in geometry:
            allowed = SVG_ATTRS[tag] | {'id', 'transform', 'fill-opacity', 'stroke-opacity', 'clip-rule',
                'fill-rule', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
                'stroke-dasharray', 'stroke-dashoffset', 'clip-path', 'mask', 'filter', 'vector-effect'}
            valid_parent = parent_tag in {'svg', 'g', 'clipPath', 'mask'}
        elif tag == 'defs':
            allowed, valid_parent = set(), parent_tag == 'svg'
        elif tag in resources:
            allowed = SVG_ATTRS.get(tag, {'id', 'x', 'y', 'width', 'height'}) | {
                'gradientTransform', 'spreadMethod', 'clipPathUnits', 'maskUnits', 'maskContentUnits',
                'filterUnits', 'primitiveUnits', 'color-interpolation-filters', 'style'}
            valid_parent = parent_tag == 'defs'
        elif tag == 'stop':
            allowed, valid_parent = SVG_ATTRS[tag], parent_tag in {'linearGradient', 'radialGradient'}
        else:
            allowed, valid_parent = filter_primitives.get(tag, set()), tag in filter_primitives and parent_tag == 'filter'
        if not valid_parent or node.attrib.keys() - allowed:
            raise ValueError('SVG contains unsupported element or attribute')
        identity = node.get('id')
        if identity is not None:
            if identity in definitions or not re.fullmatch(r'[A-Za-z_][A-Za-z0-9_.-]{0,127}', identity):
                raise ValueError('SVG IDs must be unique bounded local identifiers')
            definitions[identity] = tag
        for name, value in node.attrib.items():
            if name == 'style' and not (tag == 'mask' and re.fullmatch(r'mask-type:\s*(?:alpha|luminance);?', value)):
                raise ValueError('SVG styles other than literal native mask types are unsupported')
            if (name in SVG_RESOURCE_TYPES and value != 'none'
                    or name in {'fill', 'stroke'} and value.startswith('url(')):
                match = LOCAL_REF.fullmatch(value)
                if not match or (name in SVG_RESOURCE_TYPES and any(
                        ancestor.tag in {SVG_NS + 'clipPath', SVG_NS + 'mask'}
                        for ancestor in svg_ancestors(node, parent))):
                    raise ValueError('SVG references must target local, nonrecursive resources')
                references.add((match[1], SVG_RESOURCE_TYPES.get(name, SVG_PAINT_TYPES)))
            elif re.search(r'url\s*\(|[:\\<>@]', value, re.I) and name != 'style':
                raise ValueError('SVG contains a nonlocal or unsupported value')
    if any(definitions.get(identity) not in kinds for identity, kinds in references):
        raise ValueError('SVG references must resolve to the expected resource type')
    sizes = [root.get('width'), root.get('height')]
    if sizes == [None, None]:
        parts = re.split(r'[ ,\s]+', root.get('viewBox', '').strip())
        sizes = parts[2:] if len(parts) == 4 and all(re.fullmatch(NUMBER, part) for part in parts) else []
    if len(sizes) != 2 or any(not size or not re.fullmatch(NUMBER + r'(?:px)?', size) for size in sizes):
        raise ValueError('SVG requires a numeric viewport or viewBox')
    return [float(size.removesuffix('px')) for size in sizes], 'px'


def svg_ancestors(node, parent):
    while node in parent:
        node = parent[node]
        yield node


def jpeg_size(data):
    if not data.startswith(b'\xff\xd8') or not data.endswith(b'\xff\xd9'):
        raise ValueError('Invalid JPEG framing')
    offset, dimensions, scanned = 2, None, False
    marker_pattern = re.compile(rb'\xff+([^\xff])')
    while offset + 4 < len(data) and data[offset] == 255:
        offset += 1
        while data[offset] == 255:
            offset += 1
        marker = data[offset]
        size = int.from_bytes(data[offset + 1:offset + 3], 'big')
        end = offset + 1 + size
        if size < 2 or end >= len(data) - 1:
            break
        if marker in {0xc0, 0xc1, 0xc2} and size >= 11:
            if dimensions or size != 8 + data[offset + 8] * 3:
                break
            dimensions = [int.from_bytes(data[offset + p:offset + p + 2], 'big') for p in (6, 4)]
        if marker == 0xda and dimensions and end < len(data) - 2:
            for next_marker in marker_pattern.finditer(data, end):
                kind = next_marker[1][0]
                if kind == 0 or 0xd0 <= kind <= 0xd7:
                    continue
                scanned = scanned or next_marker.start() > end
                if kind == 0xd9 and scanned and next_marker.end() == len(data):
                    return dimensions, 'px'
                end = next_marker.start()
                break
        offset = end
    raise ValueError('JPEG frame dimensions and scan required')


def pdf_size(data):
    ending = re.search(rb'startxref\s+(\d{1,9})\s+%%EOF\s*\Z', data)
    if not re.match(rb'%PDF-[12]\.[0-9][\r\n]', data) or not ending:
        raise ValueError('Invalid PDF framing')
    xref = int(ending[1])
    table = re.match(rb'xref\s+0\s+(\d{1,5})[^\S\r\n]*[\r\n]+', data[xref:])
    if not table or xref >= ending.start():
        raise ValueError('PDF requires a traditional cross-reference table')
    cursor = xref + table.end()
    pages = []
    for index in range(int(table[1])):
        entry = re.match(rb'(\d{10}) (\d{5}) ([nf])[^\S\r\n]*[\r\n]+', data[cursor:cursor + 24])
        if not entry:
            raise ValueError('Malformed PDF cross-reference entry')
        cursor += entry.end()
        if entry[3] == b'f':
            continue
        offset = int(entry[1])
        obj = re.match(fr'{index}\s+{int(entry[2])}\s+obj\b'.encode(), data[offset:offset + 64])
        if not obj or offset >= xref:
            raise ValueError('Invalid PDF object offset')
        start = offset + obj.end()
        end = re.compile(rb'\b(?:endobj|stream)\b').search(data, start, xref)
        if not end:
            raise ValueError('Malformed PDF object')
        dictionary = data[start:end.start()]
        if re.search(rb'/Type\s*/Page\b', dictionary):
            pages.append(dictionary)
    if not re.match(rb'trailer\s*<<', data[cursor:]) or len(pages) != 1:
        raise ValueError('PDF requires one directly sized page')
    page = pages[0]
    # shortcut: native single-page exports with direct boxes, use a PDF parser if inherited boxes are needed.
    box = 'CropBox' if b'/CropBox' in page else 'MediaBox'
    coordinates = re.findall(fr'/{box}\s*\[\s*({NUMBER})\s+({NUMBER})\s+({NUMBER})\s+({NUMBER})\s*\]'.encode(), page)
    if len(coordinates) != 1 or re.search(rb'/(?:Rotate|UserUnit)\b', page):
        raise ValueError('Unsupported PDF page box, rotation or units')
    left, bottom, right, top = map(float, coordinates[0])
    return [right - left, top - bottom], 'pt'


def measure(data, format):
    if not 0 < len(data) <= MAX_ASSET_BYTES:
        raise ValueError('Export exceeds the per-item byte bound or is empty')
    if format == 'PNG' and valid_png(data):
        dimensions = [int.from_bytes(data[offset:offset + 4], 'big') for offset in (16, 20)]
        unit = 'px'
    elif format == 'JPG':
        dimensions, unit = jpeg_size(data)
    elif format == 'SVG':
        dimensions, unit = svg_size(data)
    elif format == 'PDF':
        dimensions, unit = pdf_size(data)
    else:
        raise ValueError('Invalid or unsupported export format')
    if any(not math.isfinite(size) or not 0 < size <= EXPORT_LIMITS['maxOutputDimension'] for size in dimensions):
        raise ValueError('Export dimensions are outside supported bounds')
    return dict(zip(('width', 'height', 'unit'), (*dimensions, unit)))


@contextmanager
def directory(parts, *, start=None):
    fd = os.dup(start) if start is not None else os.open('/', os.O_DIRECTORY | os.O_RDONLY)
    try:
        for part in parts:
            child = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = child
        yield fd
    finally:
        os.close(fd)


@contextmanager
def root_directory(path, *, write=False):
    parts = Path(path).expanduser().absolute().parts[1:]
    if '..' in parts:
        raise ValueError('Root directory must be an explicit path without traversal')
    with directory(parts) as fd:
        fcntl.flock(fd, fcntl.LOCK_EX if write else fcntl.LOCK_SH)
        yield fd


def read_file(parent, name, limit, *, missing=False, private=False):
    try:
        fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=parent)
    except FileNotFoundError:
        if missing:
            return None, None
        raise
    with os.fdopen(fd, 'rb') as stream:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_size > limit:
            raise ValueError('Expected a bounded regular file')
        if private and (info.st_uid != os.getuid() or info.st_mode & 0o077):
            raise ValueError('Expected an owner-only control file')
        data = stream.read(limit + 1)
        if len(data) > limit or signature(os.fstat(fd)) != signature(info):
            raise ValueError('File changed while reading')
    return data, info


def signature(info):
    return (info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_mode,
            info.st_uid, info.st_gid, info.st_nlink, info.st_ctime_ns)


def exchange_files(source, destination, name):
    library = ctypes.CDLL(None, use_errno=True)
    if sys.platform == 'darwin':
        exchange = getattr(library, 'renameatx_np', None)  # RENAME_SWAP
    elif sys.platform.startswith('linux'):
        exchange = getattr(library, 'renameat2', None)  # RENAME_EXCHANGE
    else:
        exchange = None
    if exchange is None:
        raise OSError(errno.ENOTSUP, 'Atomic file exchange is unavailable')
    exchange.argtypes = (ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint)
    exchange.restype = ctypes.c_int
    encoded = os.fsencode(name)
    if exchange(source, encoded, destination, encoded, 2) != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error))


class PublishConflict(ValueError):
    def __init__(self, recovery_path):
        self.recovery_path = recovery_path
        super().__init__(f'Could not verify the displaced entry after publication. Check '
                         f'{recovery_path} relative to the target directory for recovery.')


def observed_sha(parent, name):
    """Digest of the entry now at name, or None when it is absent or no longer a readable regular file."""
    try:
        data = read_file(parent, name, MAX_ASSET_BYTES, missing=True)[0]
    except (OSError, ValueError):
        return None
    return None if data is None else workspace.digest(data)


def publish(parent, name, data, baseline, *, write):
    """Compare-and-swap one file and report the hashes this call observed before and after it."""
    before, info = read_file(parent, name, MAX_ASSET_BYTES, missing=True)
    current = workspace.digest(before) if before is not None else None

    def result(status, reason=None, after=current):
        return {'status': status, 'before_sha256': current, 'after_sha256': after} | (
            {'reason': reason} if reason else {})

    def raced(reason):
        return result('conflict', reason, observed_sha(parent, name))

    def written():
        after = observed_sha(parent, name)
        if after != workspace.digest(data):
            return result('conflict', 'Target changed after publication', after)
        return result('written', after=after)

    if before == data:
        return result('unchanged')
    if current != baseline:
        return result('conflict', 'Target bytes differ from the reviewed baseline')
    if info is not None and info.st_nlink != 1:
        return result('conflict', f'Target has {info.st_nlink} hard links; replacing it would detach the other links')
    if not write:
        return result('ready')
    temporary = '.asset-exchange-' + secrets.token_hex(16)
    os.mkdir(temporary, 0o700, dir_fd=parent)
    keep = False
    try:
        with directory([temporary], start=parent) as staging:
            try:
                private_io.atomic_write_dir_fd(staging, name, data, exclusive=True)
                if info is None:
                    try:
                        os.link(name, name, src_dir_fd=staging, dst_dir_fd=parent, follow_symlinks=False)
                    except FileExistsError:
                        return raced('Target was created by another writer during publication')
                    return written()

                with os.fdopen(os.open(name, os.O_RDONLY | os.O_NOFOLLOW, dir_fd=staging), 'rb') as stream:
                    os.fchmod(stream.fileno(), stat.S_IMODE(info.st_mode) & 0o777)
                    prepared = os.fstat(stream.fileno())
                try:
                    latest = os.stat(name, dir_fd=parent, follow_symlinks=False)
                except FileNotFoundError:
                    return raced('Target was removed during publication')
                if signature(latest) != signature(info):
                    return raced('Target changed during publication')

                # After the exchange even an unverified entry belongs to the editor.
                recovery = f'{temporary}/{name}'
                keep = True
                try:
                    exchange_files(staging, parent, name)
                except OSError as error:
                    try:
                        staged = os.stat(name, dir_fd=staging, follow_symlinks=False)
                    except OSError:
                        raise PublishConflict(recovery) from error
                    if signature(staged) != signature(prepared):
                        raise PublishConflict(recovery) from error
                    keep = False
                    if isinstance(error, FileNotFoundError):
                        return raced('Target was removed during publication')
                    raise

                try:
                    displaced, moved = read_file(staging, name, MAX_ASSET_BYTES)
                except (OSError, ValueError) as error:
                    raise PublishConflict(recovery) from error
                # Exchange can change ctime even if the inode and bytes match.
                if displaced != before or signature(moved)[:-1] != signature(info)[:-1]:
                    raise PublishConflict(recovery)
                # shortcut: atomic saves are covered, later writes through old descriptors need retained backups.
                keep = False
                return written()
            finally:
                if not keep:
                    try:
                        os.unlink(name, dir_fd=staging)
                    except FileNotFoundError:
                        pass
    finally:
        if not keep:
            os.rmdir(temporary, dir_fd=parent)
