import { isCompactChartDocument } from './compact.js';

export const CHART_OPTION_SCHEMA_VERSION = 1;

const VALUE_STYLES = new Set( [ 'number', 'compact', 'currency', 'percent' ] );
const DATE_STYLES = new Set( [ 'short', 'medium', 'long' ] );
const TICK_DENSITIES = new Set( [ 'auto', 'sparse', 'dense' ] );
const SCALE_TYPES = new Set( [ 'auto', 'linear', 'log', 'symlog' ] );
const CATEGORY_ORDERS = new Set( [
	'original',
	'alphabetical',
	'value-ascending',
	'value-descending',
] );
const LEGEND_POSITIONS = new Set( [ 'top', 'bottom', 'hidden' ] );
const HEIGHT_PRESETS = new Set( [ 'auto', 'compact', 'medium', 'tall' ] );
const BAR_GAPS = new Set( [ 'compact', 'normal', 'wide' ] );
const BAR_RADII = new Set( [ 'none', 'subtle', 'rounded' ] );
const LINE_CURVES = new Set( [ 'linear', 'step', 'monotone-x' ] );
const LINE_WIDTHS = new Set( [ 'thin', 'regular', 'bold' ] );
const POINT_SIZES = new Set( [ 'small', 'medium', 'large' ] );
const PIE_LABEL_STYLES = new Set( [ 'percentage', 'value' ] );
const HISTOGRAM_NORMALIZATIONS = new Set( [ 'count', 'percent' ] );
const HEATMAP_SCHEMES = new Set( [
	'blues',
	'greens',
	'oranges',
	'purples',
	'viridis',
	'rdbu',
] );
const SERIES_TRANSFORMS = new Set( [
	'none',
	'rolling-average',
	'cumulative',
	'indexed',
] );

function isObject( value ) {
	return Boolean(
		value && typeof value === 'object' && ! Array.isArray( value )
	);
}

function allowed( value, values, fallback ) {
	return typeof value === 'string' && values.has( value ) ? value : fallback;
}

function optionalFiniteNumber( value ) {
	if ( value === null || value === '' || typeof value === 'undefined' ) {
		return null;
	}

	const number = Number( value );
	return Number.isFinite( number ) ? number : null;
}

function normalizeAxisScale( value ) {
	const input = isObject( value ) ? value : {};
	const minimum = optionalFiniteNumber( input.minimum );
	const maximum = optionalFiniteNumber( input.maximum );

	return {
		type: allowed( input.type, SCALE_TYPES, 'auto' ),
		minimum,
		maximum:
			minimum !== null && maximum !== null && maximum <= minimum
				? null
				: maximum,
		tickDensity: allowed( input.tickDensity, TICK_DENSITIES, 'auto' ),
	};
}

export function normalizeFormattingSchema( value ) {
	const input = isObject( value ) ? value : {};
	const decimalPlaces =
		Number.isInteger( input.decimalPlaces ) &&
		input.decimalPlaces >= 0 &&
		input.decimalPlaces <= 4
			? input.decimalPlaces
			: 'auto';
	const currency =
		typeof input.currency === 'string' &&
		/^[A-Z]{3}$/.test( input.currency.trim().toUpperCase() )
			? input.currency.trim().toUpperCase()
			: 'USD';

	return {
		...input,
		schemaVersion: CHART_OPTION_SCHEMA_VERSION,
		valueStyle: allowed( input.valueStyle, VALUE_STYLES, 'number' ),
		currency,
		decimalPlaces,
		dateStyle: allowed( input.dateStyle, DATE_STYLES, 'medium' ),
	};
}

export function normalizeScaleSchema( value ) {
	const input = isObject( value ) ? value : {};
	const color = isObject( input.color ) ? input.color : {};

	return {
		...input,
		schemaVersion: CHART_OPTION_SCHEMA_VERSION,
		x: normalizeAxisScale( input.x ),
		y: normalizeAxisScale( input.y ),
		color: {
			...color,
			scheme: allowed( color.scheme, HEATMAP_SCHEMES, 'blues' ),
			reverse: Boolean( color.reverse ),
			midpoint: optionalFiniteNumber( color.midpoint ),
		},
	};
}

export function normalizeTransformSchema( value ) {
	const input = isObject( value ) ? value : {};
	const histogram = isObject( input.histogram ) ? input.histogram : {};
	const heatmap = isObject( input.heatmap ) ? input.heatmap : {};
	const regression = isObject( input.regression ) ? input.regression : {};
	const series = isObject( input.series ) ? input.series : {};
	const categoryLimit = isObject( input.categoryLimit )
		? input.categoryLimit
		: {};
	const uncertainty = isObject( input.uncertainty ) ? input.uncertainty : {};
	const thresholds =
		Number.isInteger( histogram.thresholds ) &&
		histogram.thresholds >= 4 &&
		histogram.thresholds <= 50
			? histogram.thresholds
			: 'auto';

	return {
		...input,
		schemaVersion: CHART_OPTION_SCHEMA_VERSION,
		categoryOrder: allowed(
			input.categoryOrder,
			CATEGORY_ORDERS,
			'original'
		),
		histogram: {
			...histogram,
			thresholds,
			normalization: allowed(
				histogram.normalization,
				HISTOGRAM_NORMALIZATIONS,
				'count'
			),
			showMean: Boolean( histogram.showMean ),
			showMedian: Boolean( histogram.showMedian ),
			cumulative: Boolean( histogram.cumulative ),
		},
		heatmap: {
			...heatmap,
			showCellValues: Boolean( heatmap.showCellValues ),
		},
		regression: {
			...regression,
			showConfidence: Boolean( regression.showConfidence ),
		},
		series: {
			...series,
			mode: allowed( series.mode, SERIES_TRANSFORMS, 'none' ),
			window:
				Number.isInteger( series.window ) &&
				series.window >= 2 &&
				series.window <= 12
					? series.window
					: 3,
		},
		categoryLimit: {
			...categoryLimit,
			count:
				Number.isInteger( categoryLimit.count ) &&
				categoryLimit.count >= 2 &&
				categoryLimit.count <= 20
					? categoryLimit.count
					: null,
			otherLabel:
				typeof categoryLimit.otherLabel === 'string' &&
				categoryLimit.otherLabel.trim()
					? categoryLimit.otherLabel.trim().slice( 0, 40 )
					: 'Other',
		},
		uncertainty: {
			...uncertainty,
			enabled: Boolean( uncertainty.enabled ),
			lowerColumn:
				typeof uncertainty.lowerColumn === 'string'
					? uncertainty.lowerColumn.trim()
					: '',
			upperColumn:
				typeof uncertainty.upperColumn === 'string'
					? uncertainty.upperColumn.trim()
					: '',
		},
	};
}

export function normalizePresentationSchema( value ) {
	const input = isObject( value ) ? value : {};

	return {
		...input,
		schemaVersion: CHART_OPTION_SCHEMA_VERSION,
		showGrid: typeof input.showGrid === 'boolean' ? input.showGrid : true,
		showValues: Boolean( input.showValues ),
		legendPosition: allowed(
			input.legendPosition,
			LEGEND_POSITIONS,
			'top'
		),
		height: allowed( input.height, HEIGHT_PRESETS, 'auto' ),
		barGap: allowed( input.barGap, BAR_GAPS, 'normal' ),
		barRadius: allowed( input.barRadius, BAR_RADII, 'none' ),
		lineCurve: allowed( input.lineCurve, LINE_CURVES, 'linear' ),
		lineWidth: allowed( input.lineWidth, LINE_WIDTHS, 'regular' ),
		pointSize: allowed( input.pointSize, POINT_SIZES, 'medium' ),
		pieLabelStyle: allowed(
			input.pieLabelStyle,
			PIE_LABEL_STYLES,
			'percentage'
		),
	};
}

export function getTickCount( density ) {
	switch ( density ) {
		case 'sparse':
			return 4;
		case 'dense':
			return 10;
		default:
			return undefined;
	}
}

export function getChartHeight( presentation, fallback ) {
	switch ( presentation?.height ) {
		case 'compact':
			return 280;
		case 'medium':
			return 360;
		case 'tall':
			return 480;
		default:
			return fallback;
	}
}

export function getBarInsets( presentation ) {
	switch ( presentation?.barGap ) {
		case 'compact':
			return { inset: 0.5 };
		case 'wide':
			return { inset: 3 };
		default:
			return { inset: 1.5 };
	}
}

export function getBarRadius( presentation ) {
	switch ( presentation?.barRadius ) {
		case 'subtle':
			return 3;
		case 'rounded':
			return 7;
		default:
			return 0;
	}
}

export function getPointRadius( presentation ) {
	switch ( presentation?.pointSize ) {
		case 'small':
			return 3;
		case 'large':
			return 7;
		default:
			return 5;
	}
}

export function getLineStrokeWidth( presentation ) {
	switch ( presentation?.lineWidth ) {
		case 'thin':
			return 1;
		case 'bold':
			return 3;
		default:
			return 1.5;
	}
}

export function applySharedRenderOptions( options, document ) {
	const sparkline = isCompactChartDocument( document );
	const next = {
		...options,
		height: sparkline
			? { compact: 64, medium: 96, tall: 128 }[
					document?.presentation?.height
			  ] || 96
			: getChartHeight( document?.presentation, options.height ),
	};
	const fixedAxes = next.chartquillFixedAxes || [];
	delete next.chartquillFixedAxes;

	[ 'x', 'y' ].forEach( ( axis ) => {
		if (
			fixedAxes.includes( axis ) ||
			! next[ axis ] ||
			typeof next[ axis ] !== 'object'
		) {
			return;
		}

		const scale = document?.scales?.[ axis ];
		const ticks = getTickCount( scale?.tickDensity );
		const type = scale?.type;
		const minimum = scale?.minimum;
		const maximum = scale?.maximum;

		next[ axis ] = { ...next[ axis ] };
		if ( ticks ) {
			next[ axis ].ticks = ticks;
		}
		// A recipe with an explicit band domain owns the category positions.
		if (
			next[ axis ].type === 'band' &&
			Array.isArray( next[ axis ].domain )
		) {
			return;
		}
		if ( type && type !== 'auto' ) {
			next[ axis ].type = type;
		}
		if ( Number.isFinite( minimum ) && Number.isFinite( maximum ) ) {
			next[ axis ].domain = [ minimum, maximum ];
		}
	} );

	if ( next.chartquillLegend ) {
		const position = document?.presentation?.legendPosition || 'top';
		next.chartquillLegend =
			position === 'hidden'
				? null
				: { ...next.chartquillLegend, position };
	}

	return next;
}
