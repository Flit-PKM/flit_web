/** Split and patch note Markdown without re-dumping unrelated YAML. */

import { RELATIONSHIP_TYPES, type RelationshipType } from '$lib/types/vault';

const KEY_LINE = /^([A-Za-z0-9_/-]+)\s*:(.*)$/;
const BLOCK_ITEM = /^(\s*)-\s+(.*)$/;
const WIKI_RE = /^\[\[([^[\]]+?)]]$/;

export interface SplitNote {
	prefix: string;
	body: string;
	nl: string;
}

export function splitNote(text: string): SplitNote {
	const bom = text.startsWith('\ufeff') ? '\ufeff' : '';
	const rest = bom ? text.slice(1) : text;
	const nl = rest.startsWith('---\r\n') || rest.slice(0, 8).includes('\r\n') ? '\r\n' : '\n';
	const opener = rest.startsWith('---\r\n') ? '---\r\n' : rest.startsWith('---\n') ? '---\n' : null;
	if (!opener) return { prefix: '', body: text, nl };

	const after = rest.slice(opener.length);
	const closer = `${nl}---`;
	const idx = after.indexOf(closer);
	if (idx === -1) {
		if (after.startsWith('---')) {
			let body = after.slice(3);
			if (body.startsWith('\r\n')) body = body.slice(2);
			else if (body.startsWith('\n')) body = body.slice(1);
			return {
				prefix: bom + opener + '---' + (body === after.slice(3) ? '' : nl),
				body: bom ? bom + body : body,
				nl
			};
		}
		return { prefix: '', body: text, nl };
	}

	let body = after.slice(idx + closer.length);
	let prefixEnd = bom.length + opener.length + idx + closer.length;
	if (body.startsWith('\r\n')) {
		body = body.slice(2);
		prefixEnd += 2;
	} else if (body.startsWith('\n')) {
		body = body.slice(1);
		prefixEnd += 1;
	} else if (body.startsWith('\r')) {
		body = body.slice(1);
		prefixEnd += 1;
	}
	return { prefix: text.slice(0, prefixEnd), body, nl };
}

export function joinNote(prefix: string, body: string): string {
	return prefix + body;
}

function innerOf(prefix: string, nl: string): string | null {
	if (!prefix) return null;
	const bom = prefix.startsWith('\ufeff') ? 1 : 0;
	const opener = `---${nl}`;
	if (
		!prefix.slice(bom).startsWith(opener) &&
		!prefix.slice(bom).startsWith('---\n') &&
		!prefix.slice(bom).startsWith('---\r\n')
	) {
		return null;
	}
	const start = prefix.indexOf(nl, bom) + nl.length;
	const closer = `${nl}---`;
	const end = prefix.lastIndexOf(closer);
	if (end < start) return prefix.slice(start).replace(/^---/, '');
	return prefix.slice(start, end);
}

function unquote(value: string): string {
	const trimmed = value.trim();
	if (
		(trimmed.startsWith('"') && trimmed.endsWith('"')) ||
		(trimmed.startsWith("'") && trimmed.endsWith("'"))
	) {
		return trimmed.slice(1, -1);
	}
	return trimmed;
}

function parseFlowList(raw: string): string[] {
	const inner = raw.trim().slice(1, -1).trim();
	if (!inner) return [];
	const values: string[] = [];
	let current = '';
	let quote: '"' | "'" | null = null;
	for (let i = 0; i < inner.length; i++) {
		const ch = inner[i];
		if (quote) {
			if (ch === '\\' && quote === '"' && i + 1 < inner.length) {
				current += inner[++i];
				continue;
			}
			if (ch === quote) {
				quote = null;
				continue;
			}
			current += ch;
			continue;
		}
		if (ch === '"' || ch === "'") {
			quote = ch;
			continue;
		}
		if (ch === ',') {
			if (current.trim()) values.push(unquote(current));
			current = '';
			continue;
		}
		current += ch;
	}
	if (current.trim()) values.push(unquote(current));
	return values;
}

function readList(inner: string | null, key: string, nl: string): string[] {
	if (inner == null) return [];
	const lines = inner === '' ? [] : inner.split(nl);
	for (let i = 0; i < lines.length; i++) {
		const match = KEY_LINE.exec(lines[i] ?? '');
		if (!match || match[1] !== key) continue;
		const rest = (match[2] ?? '').trim();
		if (rest.startsWith('[')) return parseFlowList(rest);
		if (rest) {
			if (key === 'tags' || key === 'tag') {
				return rest
					.split(/[,\s]+/)
					.map((part) => part.trim().replace(/^#/, ''))
					.filter(Boolean);
			}
			return [unquote(rest)];
		}
		const values: string[] = [];
		for (let j = i + 1; j < lines.length; j++) {
			const item = BLOCK_ITEM.exec(lines[j] ?? '');
			if (!item) break;
			values.push(unquote(item[2] ?? ''));
		}
		return values;
	}
	return [];
}

export function noteTags(content: string): string[] {
	const { prefix, nl } = splitNote(content);
	const inner = innerOf(prefix, nl);
	const tags = readList(inner, 'tags', nl);
	return tags.length > 0 ? tags : readList(inner, 'tag', nl);
}

export function noteRelationships(content: string): Record<RelationshipType, string[]> {
	const { prefix, nl } = splitNote(content);
	const inner = innerOf(prefix, nl);
	const out = {} as Record<RelationshipType, string[]>;
	for (const key of RELATIONSHIP_TYPES) {
		out[key] = readList(inner, key, nl);
	}
	return out;
}

function quoteScalar(value: string): string {
	if (value === '' || /[:#{}[\],&*?|>!%@`'"\n]/.test(value) || /^[-?]/.test(value)) {
		return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
	}
	if (['true', 'false', 'null', 'yes', 'no', 'on', 'off'].includes(value.toLowerCase())) {
		return `"${value}"`;
	}
	return value;
}

function findKeySpan(
	lines: string[],
	key: string
): { start: number; end: number; style: string } | null {
	for (let i = 0; i < lines.length; i++) {
		const match = KEY_LINE.exec(lines[i] ?? '');
		if (!match || match[1] !== key) continue;
		const rest = (match[2] ?? '').trim();
		if (rest.startsWith('[') || rest !== '') {
			return { start: i, end: i + 1, style: rest.startsWith('[') ? 'flow' : 'scalar' };
		}
		let end = i + 1;
		while (end < lines.length && BLOCK_ITEM.test(lines[end] ?? '')) end += 1;
		return { start: i, end, style: 'block' };
	}
	return null;
}

function rebuild(prefix: string, body: string, lines: string[], nl: string): string {
	const bom = prefix.startsWith('\ufeff') || body.startsWith('\ufeff') ? '\ufeff' : '';
	const cleanBody = body.startsWith('\ufeff') ? body.slice(1) : body;
	const inner = lines.join(nl);
	const fm = `---${nl}${inner}${nl}---`;
	return cleanBody ? `${bom}${fm}${nl}${cleanBody}` : `${bom}${fm}${nl}`;
}

export function setFrontmatterList(text: string, key: string, values: string[]): string {
	const { prefix, body, nl } = splitNote(text);
	const inner = innerOf(prefix, nl);
	const hadFm = inner != null;
	const lines =
		!hadFm || inner === ''
			? []
			: inner.split(nl).filter((line, i, arr) => !(arr.length === 1 && line === ''));
	const span = hadFm ? findKeySpan(lines, key) : null;

	if (span == null) {
		const next = [...lines];
		if (values.length > 0) {
			next.push(`${key}:`);
			for (const value of values) next.push(`  - ${quoteScalar(value)}`);
		} else {
			next.push(`${key}: []`);
		}
		return rebuild(prefix, body, next, nl);
	}

	const next = lines.slice(0, span.start);
	if (span.style === 'flow') {
		next.push(`${key}: [${values.map(quoteScalar).join(', ')}]`);
	} else if (span.style === 'scalar' && values.length === 0) {
		next.push(`${key}: []`);
	} else if (span.style === 'scalar') {
		next.push(`${key}:`);
		for (const value of values) next.push(`  - ${quoteScalar(value)}`);
	} else {
		let indent = '  ';
		if (span.end > span.start + 1) {
			const item = BLOCK_ITEM.exec(lines[span.start + 1] ?? '');
			if (item?.[1]) indent = item[1];
		}
		if (values.length > 0) {
			next.push(`${key}:`);
			for (const value of values) next.push(`${indent}- ${quoteScalar(value)}`);
		} else {
			next.push(`${key}: []`);
		}
	}
	next.push(...lines.slice(span.end));
	return rebuild(prefix, body, next, nl);
}

export function wikiTarget(raw: string): string {
	const match = WIKI_RE.exec(raw.trim());
	if (!match) return raw.trim();
	let inner = match[1] ?? '';
	if (inner.includes('|')) inner = inner.split('|', 1)[0] ?? inner;
	if (inner.includes('#')) inner = inner.split('#', 1)[0] ?? inner;
	return inner.trim();
}

export function asWikilink(target: string): string {
	const trimmed = target.trim();
	return trimmed.startsWith('[[') ? trimmed : `[[${trimmed}]]`;
}
