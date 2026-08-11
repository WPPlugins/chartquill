import { __, sprintf } from '@wordpress/i18n';

import { getChartHeight, getTickCount } from '../option-schemas';
import {
	getRecipeModeExtension,
	hasRecipeModeExtension,
} from '../recipe-mode-extensions';
import {
	formatPercentage,
	formatValue,
	getAccentColor,
	getChartAriaOptions,
	getChartStyle,
	getColumn,
	toFiniteNumber,
} from './shared';

export const HISTOGRAM_RECIPE_ERROR_CODES = Object.freeze( {
	MISSING_VALUE_COLUMN: 'histogram-missing-value-column',
	INVALID_VALUES: 'histogram-invalid-values',
} );

export function validateHistogramRecipe( document ) {
	const column = getColumn( document, document?.encoding?.x );
	const errors = [];

	if ( ! column || column.type !== 'number' ) {
		errors.push( HISTOGRAM_RECIPE_ERROR_CODES.MISSING_VALUE_COLUMN );
		return errors;
	}

	if (
		! document.data.rows.length ||
		document.data.rows.some(
			( row ) => toFiniteNumber( row[ column.id ] ) === null
		)
	) {
		errors.push( HISTOGRAM_RECIPE_ERROR_CODES.INVALID_VALUES );
	}

	return errors;
}

function getMedian( values ) {
	const sorted = [ ...values ].sort( ( first, second ) => first - second );
	const middle = Math.floor( sorted.length / 2 );

	return sorted.length % 2
		? sorted[ middle ]
		: ( sorted[ middle - 1 ] + sorted[ middle ] ) / 2;
}

export function compileHistogramRecipe( {
	Plot,
	document,
	width = 640,
	fallbackAriaLabel = __( 'Chart', 'chartquill' ),
} ) {
	if (
		document?.recipe?.options?.mode !== 'histogram' ||
		validateHistogramRecipe( document ).length
	) {
		return null;
	}

	const valueColumn = getColumn( document, document.encoding.x );
	const data = document.data.rows.map( ( row ) => ( {
		value: toFiniteNumber( row[ valueColumn.id ] ),
	} ) );
	const valueDetails = data.map( ( row, index ) =>
		sprintf(
			/* translators: 1: observation number, 2: formatted source value. */
			__( 'Observation %1$d: %2$s', 'chartquill' ),
			index + 1,
			formatValue( row.value, document.content.unit, document.formatting )
		)
	);
	const configuredThresholds = document.transforms.histogram.thresholds;
	const isPercent = document.transforms.histogram.normalization === 'percent';
	const binOptions = {
		x: 'value',
		fill: getAccentColor( document ),
		tip: true,
	};

	if ( Number.isInteger( configuredThresholds ) ) {
		binOptions.thresholds = configuredThresholds;
	}
	let transform = Plot.binX(
		{ y: isPercent ? 'proportion' : 'count' },
		binOptions
	);

	if ( document.transforms.histogram.cumulative ) {
		transform = Plot.windowY(
			{ k: data.length, reduce: 'sum', anchor: 'end' },
			transform
		);
	}

	const values = data.map( ( row ) => row.value );
	const statistics = [];
	if ( document.transforms.histogram.showMean ) {
		statistics.push( {
			label: sprintf(
				/* translators: %s: formatted mean value. */
				__( 'Mean: %s', 'chartquill' ),
				formatValue(
					values.reduce( ( total, value ) => total + value, 0 ) /
						values.length,
					'',
					document.formatting
				)
			),
			value:
				values.reduce( ( total, value ) => total + value, 0 ) /
				values.length,
			color: '#8b0000',
		} );
	}
	if ( document.transforms.histogram.showMedian ) {
		statistics.push( {
			label: sprintf(
				/* translators: %s: formatted median value. */
				__( 'Median: %s', 'chartquill' ),
				formatValue( getMedian( values ), '', document.formatting )
			),
			value: getMedian( values ),
			color: '#0b57a4',
		} );
	}
	const marks = [ Plot.rectY( data, transform ), Plot.ruleY( [ 0 ] ) ];
	statistics.forEach( ( statistic, index ) => {
		marks.push(
			Plot.ruleX( [ statistic.value ], {
				stroke: statistic.color,
				strokeWidth: 2,
				strokeDasharray: '6,4',
			} ),
			Plot.text( [ statistic ], {
				x: 'value',
				text: 'label',
				fill: statistic.color,
				fontWeight: 600,
				frameAnchor: 'top',
				dx: 6,
				dy: 12 + index * 18,
				textAnchor: 'start',
			} )
		);
	} );

	return {
		width,
		height: getChartHeight( document.presentation, 360 ),
		marginLeft: 56,
		x: {
			label: valueColumn.label,
			nice: true,
			ticks: getTickCount( document.scales.x.tickDensity ),
		},
		y: {
			label: isPercent
				? __( 'Percentage', 'chartquill' )
				: __( 'Frequency', 'chartquill' ),
			grid: document.presentation.showGrid,
			ticks: getTickCount( document.scales.y.tickDensity ),
			...( isPercent ? { tickFormat: formatPercentage } : {} ),
			zero: true,
		},
		marks,
		chartquillValueDetails: valueDetails,
		...getChartAriaOptions( document, fallbackAriaLabel ),
		style: getChartStyle(),
	};
}

function getModeExtension( recipe ) {
	return getRecipeModeExtension(
		'histogram',
		recipe?.version || 1,
		recipe?.options?.mode
	);
}

function compile( context ) {
	if ( context.document?.recipe?.options?.mode === 'histogram' ) {
		return compileHistogramRecipe( context );
	}

	return (
		getModeExtension( context.document?.recipe )?.compile( context ) || null
	);
}

function validate( document ) {
	const errors = validateHistogramRecipe( document );
	const extension = getModeExtension( document?.recipe );

	if ( typeof extension?.validate === 'function' ) {
		errors.push( ...extension.validate( document ) );
	}

	return errors;
}

export const histogramRecipe = Object.freeze( {
	id: 'histogram',
	version: 1,
	supports: ( recipe ) =>
		recipe?.options?.mode === 'histogram' ||
		hasRecipeModeExtension(
			'histogram',
			recipe?.version || 1,
			recipe?.options?.mode
		),
	compile,
	validate,
} );
