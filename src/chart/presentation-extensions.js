const REGISTRY_SYMBOL = Symbol.for( 'chartquill.presentation-extensions.v1' );

function getState() {
	if ( ! globalThis[ REGISTRY_SYMBOL ] ) {
		globalThis[ REGISTRY_SYMBOL ] = {
			extensions: new Map(),
			listeners: new Set(),
			version: 0,
		};
	}

	return globalThis[ REGISTRY_SYMBOL ];
}

function notify( state ) {
	state.version += 1;
	Array.from( state.listeners ).forEach( ( listener ) =>
		listener( state.version )
	);
}

export function registerPresentationExtension( id, extension ) {
	if ( typeof id !== 'string' || ! id.trim() ) {
		throw new TypeError( 'Presentation extension id must be a string.' );
	}

	if ( ! extension || typeof extension !== 'object' ) {
		throw new TypeError( 'Presentation extension must be an object.' );
	}

	const state = getState();
	const registration = Symbol( id );
	state.extensions.set( id, { extension, registration } );
	notify( state );
	let active = true;

	return () => {
		if ( ! active ) {
			return;
		}

		active = false;
		if ( state.extensions.get( id )?.registration === registration ) {
			state.extensions.delete( id );
			notify( state );
		}
	};
}

export function resolveSeriesPalette( document, domain, fallback ) {
	let palette = fallback;

	getState().extensions.forEach( ( entry ) => {
		if ( typeof entry.extension.resolveSeriesPalette !== 'function' ) {
			return;
		}

		const candidate = entry.extension.resolveSeriesPalette( {
			document,
			domain,
			fallback: palette,
		} );

		if ( Array.isArray( candidate ) && candidate.length ) {
			palette = candidate;
		}
	} );

	return palette;
}

export function resolveMarkColor( document, mark, fallback ) {
	let color = fallback;

	getState().extensions.forEach( ( entry ) => {
		if ( typeof entry.extension.resolveMarkColor !== 'function' ) {
			return;
		}

		const candidate = entry.extension.resolveMarkColor( {
			document,
			mark,
			fallback: color,
		} );

		if ( typeof candidate === 'string' && candidate ) {
			color = candidate;
		}
	} );

	return color;
}

/**
 * Bundle-owned, accessible additions for the editor preview only.
 *
 * @param {Object}   document      Chart document.
 * @param {Document} ownerDocument Preview DOM document.
 */
export function createChartAdornment( document, ownerDocument ) {
	let result = null;
	getState().extensions.forEach( ( entry ) => {
		if ( typeof entry.extension.createChartAdornment === 'function' ) {
			const candidate = entry.extension.createChartAdornment( {
				document,
				ownerDocument,
			} );
			if ( candidate?.ownerDocument === ownerDocument ) {
				result = candidate;
			}
		}
	} );
	return result;
}

function getFreeRenderingDocument( document ) {
	return {
		...document,
		scales: {
			...document.scales,
			x: {
				...document.scales.x,
				type: 'auto',
				minimum: null,
				maximum: null,
			},
			y: {
				...document.scales.y,
				type: 'auto',
				minimum: null,
				maximum: null,
			},
			color: {
				...document.scales.color,
				scheme: 'blues',
				reverse: false,
				midpoint: null,
			},
		},
		transforms: {
			...document.transforms,
			histogram: {
				...document.transforms.histogram,
				thresholds: 'auto',
				normalization: 'count',
				cumulative: false,
				showMean: false,
				showMedian: false,
			},
			heatmap: {
				...document.transforms.heatmap,
				showCellValues: false,
			},
			regression: {
				...document.transforms.regression,
				showConfidence: false,
			},
			series: {
				...document.transforms.series,
				mode: 'none',
			},
			categoryLimit: {
				...document.transforms.categoryLimit,
				count: null,
			},
			uncertainty: {
				...document.transforms.uncertainty,
				enabled: false,
			},
		},
	};
}

export function resolveRenderingDocument( document ) {
	let resolved = getFreeRenderingDocument( document );

	getState().extensions.forEach( ( entry ) => {
		if ( typeof entry.extension.resolveRenderingDocument !== 'function' ) {
			return;
		}

		const candidate = entry.extension.resolveRenderingDocument( {
			document,
			fallback: resolved,
		} );

		if ( candidate && typeof candidate === 'object' ) {
			resolved = candidate;
		}
	} );

	return resolved;
}

export function decoratePlotOptions( options, context ) {
	let decorated = options;

	getState().extensions.forEach( ( entry ) => {
		if ( typeof entry.extension.decoratePlotOptions !== 'function' ) {
			return;
		}

		const candidate = entry.extension.decoratePlotOptions(
			decorated,
			context
		);

		if ( candidate && typeof candidate === 'object' ) {
			decorated = candidate;
		}
	} );

	return decorated;
}

export function subscribePresentationExtensions( listener ) {
	if ( typeof listener !== 'function' ) {
		throw new TypeError( 'Presentation listener must be a function.' );
	}

	const state = getState();
	state.listeners.add( listener );

	return () => state.listeners.delete( listener );
}

export function getPresentationExtensionVersion() {
	return getState().version;
}
