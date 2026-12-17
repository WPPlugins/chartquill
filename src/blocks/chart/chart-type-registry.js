import { __ } from '@wordpress/i18n';

import {
	areaChartIcon,
	boxPlotIcon,
	bulletChartIcon,
	bubbleChartIcon,
	calendarHeatmapIcon,
	divergingBarIcon,
	dotPlotIcon,
	dumbbellChartIcon,
	funnelChartIcon,
	donutChartIcon,
	groupedHorizontalBarIcon,
	groupedVerticalBarIcon,
	heatmapIcon,
	horizontalBarIcon,
	histogramIcon,
	lineChartIcon,
	lollipopChartIcon,
	pieChartIcon,
	scatterPlotIcon,
	scatterTrendLineIcon,
	slopeChartIcon,
	smallMultiplesIcon,
	sparklineIcon,
	stackedHorizontalBarIcon,
	stackedVerticalBarIcon,
	waterfallIcon,
	verticalBarIcon,
} from './icons';

const REGISTRY_SYMBOL = Symbol.for( 'chartquill.chart-subtype-documents.v1' );

const FAMILY_DEFINITIONS = Object.freeze( [
	Object.freeze( {
		id: 'bar',
		defaultSubtype: 'vertical-bar',
		icon: verticalBarIcon,
		title: () => __( 'Bar Chart', 'chartquill' ),
		description: () =>
			__( 'Compare categories and series with bars.', 'chartquill' ),
	} ),
	Object.freeze( {
		id: 'line',
		defaultSubtype: 'line',
		icon: lineChartIcon,
		title: () => __( 'Line Chart', 'chartquill' ),
		description: () =>
			__( 'Show change across an ordered sequence.', 'chartquill' ),
	} ),
	Object.freeze( {
		id: 'scatter',
		defaultSubtype: 'scatter',
		icon: scatterPlotIcon,
		title: () => __( 'Scatter Plot', 'chartquill' ),
		description: () =>
			__( 'Explore the relationship between two values.', 'chartquill' ),
	} ),
	Object.freeze( {
		id: 'histogram',
		defaultSubtype: 'histogram',
		icon: histogramIcon,
		title: () => __( 'Histogram', 'chartquill' ),
		description: () =>
			__( 'Show the distribution of numeric values.', 'chartquill' ),
	} ),
	Object.freeze( {
		id: 'heatmap',
		defaultSubtype: 'heatmap',
		icon: heatmapIcon,
		title: () => __( 'Heatmap', 'chartquill' ),
		description: () =>
			__(
				'Compare values across two categorical dimensions.',
				'chartquill'
			),
	} ),
	Object.freeze( {
		id: 'pie',
		defaultSubtype: 'pie',
		icon: pieChartIcon,
		title: () => __( 'Pie Chart', 'chartquill' ),
		description: () =>
			__( 'Show how categories contribute to a whole.', 'chartquill' ),
	} ),
] );

const SUBTYPE_DEFINITIONS = Object.freeze( [
	Object.freeze( {
		id: 'vertical-bar',
		familyId: 'bar',
		icon: verticalBarIcon,
		title: () => __( 'Vertical bars', 'chartquill' ),
		description: () =>
			__( 'Compare categories with vertical bars.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'vertical',
				mode: 'single',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'calendar-heatmap',
		familyId: 'heatmap',
		icon: calendarHeatmapIcon,
		title: () => __( 'Calendar heatmap', 'chartquill' ),
		description: () =>
			__(
				'Show daily intensity across weeks and weekdays.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'heatmap',
			version: 1,
			options: Object.freeze( { mode: 'calendar' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'horizontal-bar',
		familyId: 'bar',
		icon: horizontalBarIcon,
		title: () => __( 'Horizontal bars', 'chartquill' ),
		description: () =>
			__( 'Compare categories with horizontal bars.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'single',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'grouped-vertical-bar',
		familyId: 'bar',
		icon: groupedVerticalBarIcon,
		title: () => __( 'Grouped vertical bars', 'chartquill' ),
		description: () =>
			__( 'Compare multiple series within each category.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'vertical',
				mode: 'grouped',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'grouped-horizontal-bar',
		familyId: 'bar',
		icon: groupedHorizontalBarIcon,
		title: () => __( 'Grouped horizontal bars', 'chartquill' ),
		description: () =>
			__( 'Compare multiple series with horizontal bars.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'grouped',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'dot-plot',
		familyId: 'bar',
		icon: dotPlotIcon,
		title: () => __( 'Dot plot', 'chartquill' ),
		description: () =>
			__(
				'Compare categories with precise position markers.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'dot',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'lollipop-chart',
		familyId: 'bar',
		icon: lollipopChartIcon,
		title: () => __( 'Lollipop chart', 'chartquill' ),
		description: () =>
			__(
				'Compare categories with light stems and clear markers.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'lollipop',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'funnel-chart',
		familyId: 'bar',
		icon: funnelChartIcon,
		title: () => __( 'Funnel chart', 'chartquill' ),
		description: () =>
			__(
				'Show how a total narrows through ordered stages.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'funnel',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'dumbbell-chart',
		familyId: 'bar',
		icon: dumbbellChartIcon,
		title: () => __( 'Dumbbell chart', 'chartquill' ),
		description: () =>
			__( 'Compare two values across several categories.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'dumbbell',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'stacked-vertical-bar',
		familyId: 'bar',
		icon: stackedVerticalBarIcon,
		title: () => __( 'Stacked vertical bars', 'chartquill' ),
		description: () =>
			__(
				'Show how series contribute to vertical totals.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'vertical',
				mode: 'stacked',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'stacked-horizontal-bar',
		familyId: 'bar',
		icon: stackedHorizontalBarIcon,
		title: () => __( 'Stacked horizontal bars', 'chartquill' ),
		description: () =>
			__(
				'Show how series contribute to horizontal totals.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'stacked',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'bullet-chart',
		familyId: 'bar',
		icon: bulletChartIcon,
		title: () => __( 'Bullet chart', 'chartquill' ),
		description: () =>
			__(
				'Compare actual performance with a target and ranges.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'bullet',
				targetColumn: 'target',
				range1Column: 'minimum',
				range2Column: 'satisfactory',
				range3Column: 'good',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'normalized-vertical-bar',
		familyId: 'bar',
		icon: stackedVerticalBarIcon,
		title: () => `100% ${ __( 'stacked vertical bars', 'chartquill' ) }`,
		description: () =>
			__(
				'Compare each series as a share of its category total.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'vertical',
				mode: 'normalized',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'normalized-horizontal-bar',
		familyId: 'bar',
		icon: stackedHorizontalBarIcon,
		title: () => `100% ${ __( 'stacked horizontal bars', 'chartquill' ) }`,
		description: () =>
			__(
				'Compare category composition on a common percentage scale.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'normalized',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'diverging-likert-bar',
		familyId: 'bar',
		icon: divergingBarIcon,
		title: () => __( 'Diverging Likert bars', 'chartquill' ),
		description: () =>
			__(
				'Compare signed response shares around a neutral baseline.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'horizontal',
				mode: 'diverging',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'waterfall-chart',
		familyId: 'bar',
		icon: waterfallIcon,
		title: () => __( 'Waterfall', 'chartquill' ),
		description: () =>
			__(
				'Explain how positive and negative changes produce a total.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'bar',
			version: 1,
			options: Object.freeze( {
				orientation: 'vertical',
				mode: 'waterfall',
			} ),
		} ),
		matchOptions: Object.freeze( [ 'orientation', 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'line',
		familyId: 'line',
		icon: lineChartIcon,
		title: () => __( 'Line', 'chartquill' ),
		description: () =>
			__( 'Connect values across an ordered sequence.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'line',
			version: 1,
			options: Object.freeze( {
				mode: 'line',
				xScale: 'auto',
				showPoints: true,
			} ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'line-sparkline',
		familyId: 'line',
		icon: sparklineIcon,
		title: () => __( 'Line sparkline', 'chartquill' ),
		description: () =>
			__(
				'Show one compact trend without axes or a grid.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'line',
			version: 1,
			options: Object.freeze( {
				mode: 'sparkline',
				xScale: 'auto',
				showPoints: false,
			} ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'area-chart',
		familyId: 'line',
		icon: areaChartIcon,
		title: () => __( 'Area', 'chartquill' ),
		description: () =>
			__( 'Emphasize the magnitude of change over time.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'line',
			version: 1,
			options: Object.freeze( {
				mode: 'area',
				xScale: 'auto',
				showPoints: false,
			} ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'small-multiples-line',
		familyId: 'line',
		icon: smallMultiplesIcon,
		title: () => __( 'Small multiples', 'chartquill' ),
		description: () =>
			__( 'Give each series its own aligned trend panel.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'line',
			version: 1,
			options: Object.freeze( { mode: 'small-multiples' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'slope-chart',
		familyId: 'line',
		icon: slopeChartIcon,
		title: () => __( 'Slope chart', 'chartquill' ),
		description: () =>
			__(
				'Show before-and-after change for several series.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'line',
			version: 1,
			options: Object.freeze( { mode: 'slope' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'scatter',
		familyId: 'scatter',
		icon: scatterPlotIcon,
		title: () => __( 'Points', 'chartquill' ),
		description: () =>
			__( 'Plot the relationship between two measures.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'scatter',
			version: 1,
			options: Object.freeze( { mode: 'points' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'scatter-trend-line',
		familyId: 'scatter',
		icon: scatterTrendLineIcon,
		title: () => __( 'Points with trend line', 'chartquill' ),
		description: () =>
			__( 'Add an overall fitted trend to the points.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'scatter',
			version: 1,
			options: Object.freeze( { mode: 'trend' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'bubble-chart',
		familyId: 'scatter',
		icon: bubbleChartIcon,
		title: () => __( 'Bubble chart', 'chartquill' ),
		description: () =>
			__(
				'Use bubble size to encode a third numeric measure.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'scatter',
			version: 1,
			options: Object.freeze( { mode: 'bubble' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'histogram',
		familyId: 'histogram',
		icon: histogramIcon,
		title: () => __( 'Histogram', 'chartquill' ),
		description: () =>
			__(
				'Group numeric observations into automatic bins.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'histogram',
			version: 1,
			options: Object.freeze( { mode: 'histogram' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'box-plot',
		familyId: 'histogram',
		icon: boxPlotIcon,
		title: () => __( 'Box plot', 'chartquill' ),
		description: () =>
			__(
				'Summarize median, quartiles, spread, and outliers.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'histogram',
			version: 1,
			options: Object.freeze( { mode: 'box' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: true,
	} ),
	Object.freeze( {
		id: 'heatmap',
		familyId: 'heatmap',
		icon: heatmapIcon,
		title: () => __( 'Heatmap', 'chartquill' ),
		description: () =>
			__(
				'Use color intensity to compare a category matrix.',
				'chartquill'
			),
		recipe: Object.freeze( {
			id: 'heatmap',
			version: 1,
			options: Object.freeze( { mode: 'heatmap' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'pie',
		familyId: 'pie',
		icon: pieChartIcon,
		title: () => __( 'Pie', 'chartquill' ),
		description: () =>
			__( 'Show category shares as slices of a whole.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'pie',
			version: 1,
			options: Object.freeze( { mode: 'pie' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: false,
	} ),
	Object.freeze( {
		id: 'donut-chart',
		familyId: 'pie',
		icon: donutChartIcon,
		title: () => __( 'Donut', 'chartquill' ),
		description: () =>
			__( 'Use a compact ring with a central total.', 'chartquill' ),
		recipe: Object.freeze( {
			id: 'pie',
			version: 1,
			options: Object.freeze( { mode: 'donut' } ),
		} ),
		matchOptions: Object.freeze( [ 'mode' ] ),
		premium: true,
	} ),
] );

function createRegistryState() {
	return {
		documentFactories: new Map(),
		definitions: new Map(),
		listeners: new Set(),
		version: 0,
	};
}

function getRegistryState() {
	if ( ! globalThis[ REGISTRY_SYMBOL ] ) {
		globalThis[ REGISTRY_SYMBOL ] = createRegistryState();
	}
	globalThis[ REGISTRY_SYMBOL ].definitions ||= new Map();
	return globalThis[ REGISTRY_SYMBOL ];
}

function getDefinition( subtypeId ) {
	return getDefinitions().find( ( subtype ) => subtype.id === subtypeId );
}

function getDefinitions() {
	return [
		...SUBTYPE_DEFINITIONS,
		...Array.from( getRegistryState().definitions.values() ).map(
			( entry ) => entry.definition
		),
	];
}

function resolveFamily( definition ) {
	return Object.freeze( {
		...definition,
		title: definition.title(),
		description: definition.description(),
	} );
}

function resolveSubtype( definition ) {
	const createDocument =
		getRegistryState().documentFactories.get( definition.id )?.factory ||
		null;
	return Object.freeze( {
		...definition,
		title: definition.title(),
		description: definition.description(),
		available: typeof createDocument === 'function',
		createDocument,
	} );
}

function notifySubscribers( state ) {
	state.version += 1;
	Array.from( state.listeners ).forEach( ( listener ) =>
		listener( state.version )
	);
}

export function getChartFamilies() {
	return FAMILY_DEFINITIONS.map( resolveFamily );
}

export function getChartFamilyDefinition( familyId ) {
	const definition = FAMILY_DEFINITIONS.find(
		( family ) => family.id === familyId
	);
	return definition ? resolveFamily( definition ) : null;
}

export function getChartSubtypes( familyId ) {
	return getDefinitions()
		.filter( ( subtype ) => ! familyId || subtype.familyId === familyId )
		.map( resolveSubtype );
}

export function getChartSubtype( subtypeId ) {
	const definition = getDefinition( subtypeId );
	return definition ? resolveSubtype( definition ) : null;
}

export function getChartSubtypeForDocument( document ) {
	const recipe = document?.recipe;
	if ( ! recipe ) {
		return null;
	}
	const definition = getDefinitions().find(
		( subtype ) =>
			subtype.recipe.id === recipe.id &&
			subtype.recipe.version === ( recipe.version || 1 ) &&
			subtype.matchOptions.every(
				( key ) =>
					subtype.recipe.options[ key ] === recipe.options?.[ key ]
			)
	);
	return definition ? resolveSubtype( definition ) : null;
}

export function registerChartSubtypeDocument( subtypeId, factory ) {
	if ( ! getDefinition( subtypeId ) ) {
		throw new TypeError( `Unknown chart subtype: ${ subtypeId }.` );
	}
	if ( typeof factory !== 'function' ) {
		throw new TypeError(
			'Chart subtype document factory must be a function.'
		);
	}
	const state = getRegistryState();
	const registration = Symbol( subtypeId );
	state.documentFactories.set( subtypeId, { factory, registration } );
	notifySubscribers( state );
	let isRegistered = true;
	return () => {
		if ( ! isRegistered ) {
			return;
		}
		isRegistered = false;
		if (
			state.documentFactories.get( subtypeId )?.registration !==
			registration
		) {
			return;
		}
		state.documentFactories.delete( subtypeId );
		notifySubscribers( state );
	};
}

/**
 * Register bundle-owned metadata without shipping it in the common bundle.
 *
 * @param {Object} definition Subtype metadata supplied by the owning bundle.
 */
export function registerChartSubtypeDefinition( definition ) {
	if (
		typeof definition?.id !== 'string' ||
		! /^[a-z][a-z0-9-]*$/.test( definition.id ) ||
		! getChartFamilyDefinition( definition.familyId ) ||
		typeof definition.title !== 'function' ||
		typeof definition.description !== 'function' ||
		! definition.recipe?.options ||
		definition.recipe.id !== definition.familyId ||
		definition.recipe.version !== 1 ||
		! Array.isArray( definition.matchOptions ) ||
		! definition.matchOptions.length ||
		definition.matchOptions.some(
			( key ) =>
				typeof key !== 'string' ||
				! Object.hasOwn( definition.recipe.options, key )
		) ||
		SUBTYPE_DEFINITIONS.some( ( item ) => item.id === definition.id )
	) {
		throw new TypeError( 'Invalid chart subtype definition.' );
	}
	const state = getRegistryState();
	const registration = Symbol( definition.id );
	state.definitions.set( definition.id, {
		definition: Object.freeze( {
			...definition,
			matchOptions: Object.freeze( [ ...definition.matchOptions ] ),
			recipe: Object.freeze( {
				...definition.recipe,
				options: Object.freeze( { ...definition.recipe.options } ),
			} ),
		} ),
		registration,
	} );
	notifySubscribers( state );
	return () => {
		if (
			state.definitions.get( definition.id )?.registration ===
			registration
		) {
			state.definitions.delete( definition.id );
			notifySubscribers( state );
		}
	};
}

export function subscribeChartSubtypes( listener ) {
	if ( typeof listener !== 'function' ) {
		throw new TypeError( 'Chart subtype listener must be a function.' );
	}
	const state = getRegistryState();
	state.listeners.add( listener );
	let isSubscribed = true;
	return () => {
		if ( ! isSubscribed ) {
			return;
		}
		isSubscribed = false;
		state.listeners.delete( listener );
	};
}

export function getChartSubtypeRegistryVersion() {
	return getRegistryState().version;
}
