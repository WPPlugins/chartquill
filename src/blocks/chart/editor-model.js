import { getChartSubtypeForDocument } from './chart-type-registry';
import {
	createDefaultChartDocument,
	normalizeChartDocument,
} from '../../chart/chart-document';
import {
	getRecipeModeExtension,
	hasRecipeModeExtension,
} from '../../chart/recipe-mode-extensions';

export const CHART_FAMILY_DEFAULT_OPTIONS = Object.freeze( {
	heatmap: Object.freeze( {
		mode: 'heatmap',
	} ),
	histogram: Object.freeze( {
		mode: 'histogram',
	} ),
	bar: Object.freeze( {
		orientation: 'vertical',
		mode: 'single',
	} ),
	line: Object.freeze( {
		mode: 'line',
		xScale: 'auto',
		showPoints: true,
	} ),
	scatter: Object.freeze( {
		mode: 'points',
	} ),
	pie: Object.freeze( {
		mode: 'pie',
	} ),
} );

const FREE_MODES = Object.freeze( {
	heatmap: new Set( [ 'heatmap', 'calendar' ] ),
	histogram: new Set( [ 'histogram' ] ),
	bar: new Set( [ 'single', 'grouped', 'dot', 'lollipop', 'funnel' ] ),
	line: new Set( [ 'line', 'sparkline' ] ),
	scatter: new Set( [ 'points' ] ),
	pie: new Set( [ 'pie' ] ),
} );

const PREMIUM_FALLBACK_MODES = Object.freeze( {
	bar: Object.freeze( {
		stacked: 'grouped',
		bullet: 'single',
		normalized: 'grouped',
		diverging: 'grouped',
		waterfall: 'single',
		dumbbell: 'grouped',
	} ),
	histogram: Object.freeze( { box: 'histogram' } ),
	line: Object.freeze( {
		area: 'line',
		'small-multiples': 'line',
		slope: 'line',
	} ),
	scatter: Object.freeze( { bubble: 'points', trend: 'points' } ),
	pie: Object.freeze( { donut: 'pie' } ),
} );

export function getChartFamily( value ) {
	return normalizeChartDocument( value ).recipe.id;
}

export function isSampleChartDocument( value ) {
	return normalizeChartDocument( value ).content.isSample === true;
}

export function commitChartData( previous, prepared ) {
	const document = normalizeChartDocument( prepared );
	if ( ! previous.content.isSample ) {
		return document;
	}

	const previousData = JSON.stringify( previous.data );
	if ( previousData === JSON.stringify( document.data ) ) {
		return document;
	}

	const content = { ...document.content, isSample: false };
	// Styles can share rows while supplying different narratives.
	const subtype = getChartSubtypeForDocument( previous );
	const samples = [ subtype?.createDocument?.() ];
	if (
		previous.recipe.id === 'bar' &&
		previous.recipe.options.mode === 'single'
	) {
		// A saved English starter can be reopened under a different editor language.
		samples.push( createDefaultChartDocument() );
	}
	for ( const sample of samples ) {
		if ( ! sample || JSON.stringify( sample.data ) !== previousData ) {
			continue;
		}
		for ( const field of [ 'summary', 'source' ] ) {
			if ( content[ field ] === sample.content[ field ] ) {
				content[ field ] = '';
			}
		}
	}

	return { ...document, content };
}

export function isChartModeAvailable( recipeId, mode, recipeVersion = 1 ) {
	return Boolean(
		FREE_MODES[ recipeId ]?.has( mode ) ||
			hasRecipeModeExtension( recipeId, recipeVersion, mode )
	);
}

export function isPremiumChartMode( recipeId, mode ) {
	return Boolean(
		Object.prototype.hasOwnProperty.call( FREE_MODES, recipeId ) &&
			! FREE_MODES[ recipeId ].has( mode )
	);
}

export function shouldShowUnsupportedDocumentNotice(
	isSupported,
	premiumModeUnavailable
) {
	return ! isSupported && ! premiumModeUnavailable;
}

export function isSeriesRequired( value ) {
	const { recipe } = normalizeChartDocument( value );
	const extension = getRecipeModeExtension(
		recipe.id,
		recipe.version,
		recipe.options.mode
	);
	if ( typeof extension?.metadata?.seriesRequired === 'boolean' ) {
		return extension.metadata.seriesRequired;
	}

	return (
		recipe.id === 'bar' &&
		[
			'grouped',
			'stacked',
			'normalized',
			'diverging',
			'dumbbell',
		].includes( recipe.options.mode )
	);
}

export function supportsSeries( value ) {
	const { recipe } = normalizeChartDocument( value );
	const extension = getRecipeModeExtension(
		recipe.id,
		recipe.version,
		recipe.options.mode
	);
	if ( typeof extension?.metadata?.supportsSeries === 'boolean' ) {
		return extension.metadata.supportsSeries;
	}

	return (
		isSeriesRequired( value ) || [ 'line', 'scatter' ].includes( recipe.id )
	);
}

export function usesSeriesColors( value ) {
	const document = normalizeChartDocument( value );

	return Boolean(
		isSeriesRequired( document ) ||
			( [ 'line', 'scatter' ].includes( document.recipe.id ) &&
				document.encoding.series ) ||
			document.recipe.id === 'pie'
	);
}

export function switchChartFamily( value, recipeId ) {
	const document = normalizeChartDocument( value );
	const options = CHART_FAMILY_DEFAULT_OPTIONS[ recipeId ];

	if ( ! options ) {
		return document;
	}

	return normalizeChartDocument( {
		...document,
		recipe: {
			id: recipeId,
			version: 1,
			options: { ...options },
		},
		appearance: {
			...document.appearance,
			colorMode: recipeId === 'pie' ? 'series' : 'single',
		},
	} );
}

export function switchChartMode( value, mode ) {
	const document = normalizeChartDocument( value );
	const nextDocument = normalizeChartDocument( {
		...document,
		recipe: {
			...document.recipe,
			options: {
				...document.recipe.options,
				mode,
			},
		},
	} );

	return normalizeChartDocument( {
		...nextDocument,
		appearance: {
			...nextDocument.appearance,
			colorMode: usesSeriesColors( nextDocument ) ? 'series' : 'single',
		},
	} );
}

export function switchChartSubtype( value, subtype ) {
	const document = normalizeChartDocument( value );
	const recipe = subtype?.recipe;

	if (
		! recipe ||
		typeof recipe.id !== 'string' ||
		! Number.isInteger( recipe.version ) ||
		! recipe.options ||
		typeof recipe.options !== 'object'
	) {
		return document;
	}

	const nextDocument = normalizeChartDocument( {
		...document,
		recipe: {
			id: recipe.id,
			version: recipe.version,
			options: { ...recipe.options },
		},
	} );

	return normalizeChartDocument( {
		...nextDocument,
		appearance: {
			...nextDocument.appearance,
			colorMode: usesSeriesColors( nextDocument ) ? 'series' : 'single',
		},
	} );
}

export function convertPremiumModeToFree( value ) {
	const document = normalizeChartDocument( value );
	const fallback = getFreeFallbackMode(
		document.recipe.id,
		document.recipe.options.mode
	);

	if (
		! fallback ||
		! isPremiumChartMode( document.recipe.id, document.recipe.options.mode )
	) {
		return document;
	}

	return switchChartMode( document, fallback );
}

export function getFreeFallbackMode( recipeId, mode ) {
	return PREMIUM_FALLBACK_MODES[ recipeId ]?.[ mode ] || null;
}
