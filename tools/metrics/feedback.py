"""Manual, user-started feedback reports: interval deltas of local metrics, strict allowlist, explicit submit.

Nothing here runs in the background. A report is the difference between two local `/metrics/json`
snapshots of the same serve process; only allowlisted aggregate fields ever leave the PC.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
import math
from pathlib import Path
import platform
import re
import time
from typing import Any
import urllib.error
import urllib.request
import uuid

import runtime_limits

from .config import validate_http_url
from .registry import load_schema
from .secrets import SecretResolver, redact_value

SCHEMA = 'figma-flow-feedback-v1'
START_SCHEMA = 'figma-flow-feedback-start-v1'
PLUGIN_ID = 'figma-flow'

_ROOT = Path(__file__).resolve().parents[2]
_POLICY = json.loads((_ROOT / 'library' / 'figma-profile' / 'policy.json').read_bytes())
OPERATIONS = frozenset(op for ops in _POLICY['taskOperations'].values() for op in ops) | {'unknown'}
OUTCOMES = frozenset({'ok', 'error', 'uncertain', 'expired', 'unknown'})
CHANGE_TYPES = frozenset({'CREATE', 'DELETE', 'PROPERTY_CHANGE', 'unknown'})
ORIGINS = frozenset({'figma-flow-plugin', 'unknown'})
GAP_REASONS = frozenset({'unavailable', 'session_rollover', 'native_overflow', 'unknown'})
OS_FAMILIES = frozenset({'macos', 'windows', 'linux', 'other'})
INTERVALS = frozenset({'complete', 'process_restart', 'counter_reset'})
HISTOGRAMS = {
    'queue_ms': 'figma_flow_operation_queue_ms',
    'plugin_ms': 'figma_flow_operation_plugin_ms',
    'e2e_ms': 'figma_flow_operation_e2e_ms',
}
DELIVERY_FIELDS = ('export_ok', 'export_error', 'queue_dropped')

MAX_COUNT = 10 ** 9
MAX_SUM = 1e15
MAX_ROWS = 64
MAX_BOUNDS = 32
MAX_PERIOD = timedelta(days=31)
MAX_REPORT_BYTES = 65536
_TIME = re.compile(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z')
_VERSION = re.compile(r'\d{1,4}\.\d{1,4}\.\d{1,4}')
_TIME_FORMAT = '%Y-%m-%dT%H:%M:%SZ'


def plugin_version() -> str:
    return json.loads((_ROOT / 'plugin.json').read_bytes())['version']


def os_family() -> str:
    return {'Darwin': 'macos', 'Windows': 'windows', 'Linux': 'linux'}.get(platform.system(), 'other')


# ---- validation -------------------------------------------------------------------------------

def _keys(value: Any, required: set[str], optional: set[str], where: str) -> dict:
    if not isinstance(value, dict):
        raise ValueError(f'{where} must be an object')
    keys = set(value)
    if not required <= keys or keys - required - optional:
        raise ValueError(f'{where} keys must be {sorted(required)} plus optional {sorted(optional)}')
    return value


def _count(value: Any, where: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= MAX_COUNT:
        raise ValueError(f'{where} must be an integer between 0 and {MAX_COUNT}')
    return value


def _choice(value: Any, allowed: frozenset[str], where: str) -> str:
    if not isinstance(value, str) or value not in allowed:
        raise ValueError(f'{where} is not an allowed value')
    return value


def _time(value: Any, where: str) -> datetime:
    if not isinstance(value, str) or not _TIME.fullmatch(value):
        raise ValueError(f'{where} must be YYYY-MM-DDTHH:MM:SSZ')
    try:
        return datetime.strptime(value, _TIME_FORMAT).replace(tzinfo=timezone.utc)
    except ValueError:
        raise ValueError(f'{where} is not a valid UTC time') from None


def bound_key(bound: float) -> str:
    return str(int(bound)) if float(bound).is_integer() else repr(float(bound))


def _histogram(value: Any, where: str) -> dict:
    _keys(value, {'count', 'sum', 'cumulative_buckets'}, set(), where)
    count = _count(value['count'], f'{where}.count')
    total = value['sum']
    if isinstance(total, bool) or not isinstance(total, (int, float)) or not math.isfinite(total) or not 0 <= total <= MAX_SUM:
        raise ValueError(f'{where}.sum must be a finite number between 0 and {MAX_SUM:g}')
    buckets = value['cumulative_buckets']
    if not isinstance(buckets, dict) or buckets.get('+Inf') != count or not 2 <= len(buckets) <= MAX_BOUNDS + 1:
        raise ValueError(f'{where}.cumulative_buckets needs 1-{MAX_BOUNDS} bounds and "+Inf" equal to count')
    bounds = []
    for key in buckets:
        if key == '+Inf':
            continue
        try:
            bound = float(key)
        except (TypeError, ValueError):
            raise ValueError(f'{where} bucket bound {key!r} is not numeric') from None
        if not math.isfinite(bound) or bound <= 0 or bound_key(bound) != key:
            raise ValueError(f'{where} bucket bound {key!r} must be a positive canonical number')
        bounds.append(bound)
    bounds.sort()
    if len(set(bounds)) != len(bounds):
        raise ValueError(f'{where} bucket bounds must be unique')
    ordered = {bound_key(b): _count(buckets[bound_key(b)], f'{where} bucket') for b in bounds}
    ordered['+Inf'] = count
    counts = list(ordered.values())
    if any(a > b for a, b in zip(counts, counts[1:])):
        raise ValueError(f'{where} cumulative bucket counts must not decrease')
    return {'count': count, 'sum': round(float(total), 3), 'cumulative_buckets': ordered}


def validate_report(payload: Any) -> dict:
    """Return the canonical normalized report or raise ValueError. Unknown keys or values are rejected."""
    _keys(payload, {'schema', 'plugin_id', 'plugin_version', 'report_id', 'period', 'interval', 'operations'},
          {'os_family', 'live_changes', 'delivery'}, 'report')
    if payload['schema'] != SCHEMA:
        raise ValueError(f'report.schema must be {SCHEMA}')
    if payload['plugin_id'] != PLUGIN_ID:
        raise ValueError(f'report.plugin_id must be {PLUGIN_ID}')
    version = payload['plugin_version']
    if not isinstance(version, str) or not _VERSION.fullmatch(version):
        raise ValueError('report.plugin_version must be MAJOR.MINOR.PATCH')
    report_id = payload['report_id']
    try:
        parsed_id = uuid.UUID(report_id) if isinstance(report_id, str) else None
    except ValueError:
        parsed_id = None
    if parsed_id is None or parsed_id.version != 4 or str(parsed_id) != report_id:
        raise ValueError('report.report_id must be a lowercase canonical UUIDv4')
    period = _keys(payload['period'], {'start', 'end_exclusive'}, set(), 'report.period')
    start, end = _time(period['start'], 'period.start'), _time(period['end_exclusive'], 'period.end_exclusive')
    if not start < end <= start + MAX_PERIOD:
        raise ValueError('report.period must satisfy start < end_exclusive <= start + 31 days')
    interval = _choice(payload['interval'], INTERVALS, 'report.interval')

    rows = payload['operations']
    if not isinstance(rows, list) or len(rows) > MAX_ROWS:
        raise ValueError(f'report.operations must be a list of at most {MAX_ROWS} rows')
    operations = {}
    for index, row in enumerate(rows):
        where = f'operations[{index}]'
        _keys(row, {'operation', 'outcome', 'completed_count'}, set(HISTOGRAMS), where)
        key = (_choice(row['operation'], OPERATIONS, f'{where}.operation'), _choice(row['outcome'], OUTCOMES, f'{where}.outcome'))
        if key in operations:
            raise ValueError(f'{where} repeats operation and outcome')
        clean = {'operation': key[0], 'outcome': key[1], 'completed_count': _count(row['completed_count'], f'{where}.completed_count')}
        for field in HISTOGRAMS:
            if field in row:
                clean[field] = _histogram(row[field], f'{where}.{field}')
                if clean[field]['count'] > clean['completed_count']:
                    raise ValueError(f'{where}.{field}.count exceeds completed_count')
        operations[key] = clean
    report = {
        'schema': SCHEMA, 'plugin_id': PLUGIN_ID, 'plugin_version': version, 'report_id': report_id,
        'period': {'start': period['start'], 'end_exclusive': period['end_exclusive']},
        'interval': interval, 'operations': [operations[key] for key in sorted(operations)],
    }
    if 'os_family' in payload:
        report['os_family'] = _choice(payload['os_family'], OS_FAMILIES, 'report.os_family')
    if 'live_changes' in payload:
        live = _keys(payload['live_changes'], {'changes', 'gaps'}, set(), 'report.live_changes')
        report['live_changes'] = {
            'changes': _rows(live['changes'], {'change_type': CHANGE_TYPES, 'origin': ORIGINS}, 'live_changes.changes'),
            'gaps': _rows(live['gaps'], {'reason': GAP_REASONS}, 'live_changes.gaps'),
        }
    if 'delivery' in payload:
        delivery = _keys(payload['delivery'], set(DELIVERY_FIELDS), set(), 'report.delivery')
        report['delivery'] = {field: _count(delivery[field], f'delivery.{field}') for field in DELIVERY_FIELDS}
    if interval != 'complete' and (report['operations'] or 'live_changes' in report or 'delivery' in report):
        raise ValueError('An incomplete interval carries no operations, live_changes or delivery counts')
    return report


def _rows(rows: Any, labels: dict[str, frozenset[str]], where: str) -> list[dict]:
    if not isinstance(rows, list) or len(rows) > MAX_ROWS:
        raise ValueError(f'{where} must be a list of at most {MAX_ROWS} rows')
    seen = {}
    for index, row in enumerate(rows):
        _keys(row, {*labels, 'count'}, set(), f'{where}[{index}]')
        key = tuple(_choice(row[name], allowed, f'{where}[{index}].{name}') for name, allowed in labels.items())
        if key in seen:
            raise ValueError(f'{where}[{index}] repeats its labels')
        seen[key] = {**dict(zip(labels, key)), 'count': _count(row['count'], f'{where}[{index}].count')}
    return [seen[key] for key in sorted(seen)]


def canonical_bytes(report: dict) -> bytes:
    """The exact bytes previewed, written and submitted for a normalized report."""
    return (json.dumps(report, ensure_ascii=True, allow_nan=False, sort_keys=True, indent=2) + '\n').encode('ascii')


# ---- capture and delta ------------------------------------------------------------------------

def _allowed(value: Any, allowed: frozenset[str]) -> str:
    return value if isinstance(value, str) and value in allowed else 'unknown'


def totals(snapshot: dict) -> dict:
    """Fold a `figma-flow-metrics-snapshot-v1` dict into allowlisted cumulative totals; all other labels are dropped."""
    if not isinstance(snapshot, dict) or snapshot.get('schema') != 'figma-flow-metrics-snapshot-v1':
        raise ValueError('Local metrics snapshot has an unexpected schema')
    instance = snapshot.get('instance')
    if not isinstance(instance, str) or not re.fullmatch(r'[0-9a-f]{32}', instance):
        raise ValueError('Local metrics snapshot has no process instance; update and restart serve')
    _time(snapshot.get('generated_at'), 'snapshot.generated_at')
    ops: dict[str, dict] = {}
    changes: dict[str, int] = {}
    gaps: dict[str, int] = {}
    delivery = dict.fromkeys(DELIVERY_FIELDS, 0)

    def op_row(labels):
        key = _allowed(labels.get('operation'), OPERATIONS) + '|' + _allowed(labels.get('state'), OUTCOMES)
        return ops.setdefault(key, {'completed_count': 0})

    for counter in snapshot.get('counters') or []:
        name, labels, value = counter.get('name'), counter.get('labels') or {}, int(counter.get('value') or 0)
        if name == 'figma_flow_operations_total':
            op_row(labels)['completed_count'] += value
        elif name == 'figma_flow_live_changes_total':
            key = _allowed(labels.get('change_type'), CHANGE_TYPES) + '|' + _allowed(labels.get('origin'), ORIGINS)
            changes[key] = changes.get(key, 0) + value
        elif name == 'figma_flow_live_change_gaps_total':
            key = _allowed(labels.get('reason'), GAP_REASONS)
            gaps[key] = gaps.get(key, 0) + value
        elif name == 'figma_flow_metrics_export_total':
            delivery['export_ok' if labels.get('status') == 'ok' else 'export_error'] += value
        elif name == 'figma_flow_metrics_queue_dropped_total':
            delivery['queue_dropped'] += value
    names = {metric: field for field, metric in HISTOGRAMS.items()}
    for hist in snapshot.get('histograms') or []:
        field = names.get(hist.get('name'))
        if field is None:
            continue
        row = op_row(hist.get('labels') or {}).setdefault(field, {'count': 0, 'sum': 0.0, 'cumulative_buckets': {}})
        row['count'] += int(hist['count'])
        row['sum'] += float(hist['sum'])
        for bound, value in hist['buckets']:
            key = '+Inf' if bound == '+Inf' else bound_key(float(bound))
            row['cumulative_buckets'][key] = row['cumulative_buckets'].get(key, 0) + int(value)
    sources = snapshot.get('sources') or {}
    return {
        'schema': START_SCHEMA, 'instance': instance, 'generated_at': snapshot['generated_at'],
        'plugin_version': plugin_version(), 'live_changes_enabled': sources.get('live_changes') is True,
        'operations': ops, 'changes': changes, 'gaps': gaps, 'delivery': delivery,
    }


class _Reset(Exception):
    pass


def _minus(end: int, start: int) -> int:
    if end < start:
        raise _Reset
    return end - start


def _hist_delta(end: dict | None, start: dict | None) -> dict | None:
    if end is None:
        if start is not None:
            raise _Reset
        return None
    start = start or {'count': 0, 'sum': 0.0, 'cumulative_buckets': dict.fromkeys(end['cumulative_buckets'], 0)}
    if set(start['cumulative_buckets']) != set(end['cumulative_buckets']):
        raise _Reset
    count = _minus(end['count'], start['count'])
    if not count:
        return None
    return {
        'count': count,
        'sum': max(0.0, round(end['sum'] - start['sum'], 3)),
        'cumulative_buckets': {k: _minus(v, start['cumulative_buckets'][k]) for k, v in end['cumulative_buckets'].items()},
    }


def build_report(start: dict, end: dict, *, include_os: bool = False, report_id: str | None = None) -> dict:
    """Return a validated report for the interval [start, end] with a fresh UUID per export."""
    if start.get('schema') != START_SCHEMA:
        raise ValueError(f'Start file must be {START_SCHEMA}')
    if start['plugin_version'] != end['plugin_version']:
        raise ValueError('Start and end were captured by different Figma Flow versions')
    first, last = _time(start['generated_at'], 'start'), _time(end['generated_at'], 'end')
    if last < first:
        raise ValueError('End snapshot is older than the start snapshot')
    report: dict[str, Any] = {
        'schema': SCHEMA, 'plugin_id': PLUGIN_ID, 'plugin_version': end['plugin_version'],
        'report_id': report_id or str(uuid.uuid4()),
        'period': {'start': start['generated_at'], 'end_exclusive': (last + timedelta(seconds=1)).strftime(_TIME_FORMAT)},
        'interval': 'complete', 'operations': [],
    }
    if include_os:
        report['os_family'] = os_family()
    if start['instance'] != end['instance']:
        report['interval'] = 'process_restart'
        return validate_report(report)
    try:
        if start['operations'].keys() - end['operations'].keys():
            raise _Reset
        for key, row in end['operations'].items():
            before = start['operations'].get(key, {'completed_count': 0})
            out = {'completed_count': _minus(row['completed_count'], before['completed_count'])}
            for field in HISTOGRAMS:
                delta = _hist_delta(row.get(field), before.get(field))
                if delta:
                    out[field] = delta
            if out['completed_count'] or len(out) > 1:
                operation, outcome = key.split('|')
                report['operations'].append({'operation': operation, 'outcome': outcome, **out})
        if start['live_changes_enabled'] and end['live_changes_enabled']:
            report['live_changes'] = {
                'changes': [{'change_type': k.split('|')[0], 'origin': k.split('|')[1], 'count': n}
                            for k in end['changes'] if (n := _minus(end['changes'][k], start['changes'].get(k, 0)))],
                'gaps': [{'reason': k, 'count': n} for k in end['gaps'] if (n := _minus(end['gaps'][k], start['gaps'].get(k, 0)))],
            }
            if set(start['changes']) - set(end['changes']) or set(start['gaps']) - set(end['gaps']):
                raise _Reset
        report['delivery'] = {f: _minus(end['delivery'][f], start['delivery'][f]) for f in DELIVERY_FIELDS}
    except _Reset:
        report = {**report, 'interval': 'counter_reset', 'operations': []}
        report.pop('live_changes', None)
        report.pop('delivery', None)
    return validate_report(report)


def load_report_file(path: Path) -> tuple[bytes, dict]:
    """Read a report file and require that its bytes are exactly the canonical form of an allowlisted report."""
    path = Path(path)
    if path.is_symlink() or not path.is_file() or path.stat().st_size > MAX_REPORT_BYTES:
        raise ValueError('Report must be a regular file under 64 KiB')
    raw = path.read_bytes()
    try:
        report = validate_report(json.loads(raw.decode('utf-8')))
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise ValueError('Report is not JSON') from None
    if canonical_bytes(report) != raw:
        raise ValueError('Report bytes differ from the exported form; export a new report instead of editing it')
    return raw, report


# ---- explicit submission ----------------------------------------------------------------------

class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


_OPENER = urllib.request.build_opener(_NoRedirect)


def submit(path: Path, url: str, *, headers: dict[str, str] | None = None, allow_insecure_http: bool = False,
           max_retries: int = 2, timeout: float | None = None, sleep=time.sleep,
           secret_resolver: SecretResolver | None = None) -> dict:
    """POST the exact report bytes once per attempt; retries resend the same bytes and report_id."""
    if isinstance(max_retries, bool) or not 0 <= max_retries <= 5:
        raise ValueError('max_retries must be between 0 and 5')
    raw, report = load_report_file(path)
    url = validate_http_url(url, allow_insecure_http=allow_insecure_http)
    resolved = (secret_resolver or SecretResolver()).resolve_headers(headers)
    resolved['Content-Type'] = 'application/json'
    timeout = float(load_schema()['defaults']['sinkTimeoutSec']) if timeout is None else timeout
    result = {'report_id': report['report_id'], 'bytes': len(raw), 'attempts': 0, 'status': 'failed', 'http_status': None}
    for attempt in range(max_retries + 1):
        result['attempts'] = attempt + 1
        request = urllib.request.Request(url, data=raw, headers=resolved, method='POST')
        retryable = True
        try:
            with _OPENER.open(request, timeout=timeout) as response:
                result['http_status'] = int(response.status)
                response.read(runtime_limits.NETWORK['maxErrorResponseBytes'])
        except urllib.error.HTTPError as exc:
            result['http_status'] = int(exc.code)
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            result['http_status'] = None
            result['error'] = redact_value(exc)
        status = result['http_status']
        if status is not None:
            result.pop('error', None)
            if 200 <= status < 300:
                result['status'] = 'accepted'
                return result
            if status == 409:
                result['status'] = 'conflict'
                return result
            retryable = status == 429 or status >= 500
        if not retryable:
            return result
        if attempt < max_retries:
            sleep(min(8.0, 0.5 * 2 ** attempt))
    return result
