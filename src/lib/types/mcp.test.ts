import { describe, expect, it } from 'vitest';
import { normalizeMcpApiKey, normalizeMcpConnection } from './mcp';

describe('mcp space_ids', () => {
	it('keeps string space ids on keys and connections', () => {
		expect(
			normalizeMcpApiKey({ id: 1, name: 'Cursor', space_ids: ['01SPACE'] }, 0)?.space_ids
		).toEqual(['01SPACE']);
		expect(normalizeMcpConnection({ id: 2, space_ids: ['01A', '01B'] })?.space_ids).toEqual([
			'01A',
			'01B'
		]);
		expect(normalizeMcpApiKey({ id: 3 }, 0)?.space_ids).toEqual([]);
	});
});
