import { describe, expect, it } from 'vitest';
import { landingHomeGraph } from './schema';

describe('landing home graph', () => {
	it('lists Free and Flit Core offers on the web app', () => {
		const graph = landingHomeGraph()['@graph'] as Record<string, unknown>[];
		const web = graph.find((node) => node['@id'] === 'https://flit-pkm.com/#software-flit-web');
		const offers = web?.offers as Record<string, unknown>[];

		expect(offers).toHaveLength(3);
		expect(offers[0]).toMatchObject({
			'@type': 'Offer',
			name: 'Free',
			price: '0',
			priceCurrency: 'USD'
		});
		expect(offers[1]).toMatchObject({
			'@type': 'Offer',
			name: 'Flit Core',
			price: '5.99',
			priceCurrency: 'USD',
			priceSpecification: {
				'@type': 'UnitPriceSpecification',
				billingDuration: 'P1M'
			}
		});
		expect(offers[2]).toMatchObject({
			'@type': 'Offer',
			name: 'Flit Core yearly',
			price: '69.95',
			priceCurrency: 'USD',
			priceSpecification: {
				'@type': 'UnitPriceSpecification',
				billingDuration: 'P1Y'
			}
		});
	});
});
