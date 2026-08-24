import pkg from './package.json' with { type: 'json' }

/**
 * Tourism Explorer - hyperDart component configuration.
 *
 * Keywords and regexes are taken verbatim from the hackathon problem statement.
 * HD_LOCATION is the collection type that covers CITIES / COUNTRIES / REGIONS
 * (see https://hyperdart.com/docs/docs/entities/), so the resolved city arrives
 * in searchData.entities[].entityInfo.geo with lat/long already attached - which
 * is why this component never has to spend an API call on geocoding.
 */
export default {
	// import name from package.json
	name: pkg.name,
	triggers: {
		keywords: [
			'tourist attraction',
			'tourist attractions',
			'things to do',
			'places to visit',
			'landmarks',
			'sights',
			'points of interest'
		]
	},
	query_format: {
		regex: [
			'tourist\\s+attractions?\\s+(in|near)\\s+HD_LOCATION(__\\w+)?.*',
			'things\\s+to\\s+do\\s+(in|near)\\s+HD_LOCATION(__\\w+)?.*',
			'places\\s+to\\s+visit\\s+(in|near)\\s+HD_LOCATION(__\\w+)?.*',
			'landmarks\\s+(in|near)\\s+HD_LOCATION(__\\w+)?.*',
			'sights\\s+(in|near)\\s+HD_LOCATION(__\\w+)?.*',
			'points\\s+of\\s+interest\\s+(in|near)\\s+HD_LOCATION(__\\w+)?.*'
		],
		fallBackRegex: [
			'(tourist\\s+attractions?|things\\s+to\\s+do|places\\s+to\\s+visit|landmarks|sights|points\\s+of\\s+interest)\\s+(in|near)\\s+(?<HD_LOCATION>.*)'
		]
	},
	client: {
		// location of client side code
		location: pkg.module,
		// name of the UMD module
		moduleName: pkg.umdName || 'HDtourismexplorer',
		// baseURL is only used in local testing and ignored after publish
		baseURL: '/tourismexplorer'
	},
	format: {
		mainline: true,
		sidebar: true,
		fullscreen: true
		// "sidebar" / "mainline" / "ribbon" / "fullscreen"
	},
	permissions: {},
	info: {
		// key-values added here are surfaced in the compInfo section of searchData
		preferredView: 'mainline',
		dataSource: 'Geoapify Places API',
		scope: 'sights-and-attractions'
	}
}
