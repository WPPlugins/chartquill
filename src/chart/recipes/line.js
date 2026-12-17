import { __, sprintf } from '@wordpress/i18n';

import { getCompactPlotOptions } from '../compact';
import { getLineStrokeWidth, getPointRadius } from '../option-schemas';
import {
	getRecipeModeExtension,
	hasRecipeModeExtension,
} from '../recipe-mode-extensions';
import {
	getResponsiveCategoryTickFormatter,
	getResponsivePlotMargins,
} from '../responsive';
import {
	convertValue,
	formatDimensionValue,
	formatValue,
	getAccentColor,
	getChartAriaOptions,
	getChartStyle,
	getColumn,
	getSeriesColorScale,
	getSeriesDomain,
	getSeriesLegend,
	getSeriesPalette,
	getValueAxisLabel,
	uniqueInOrder,
} from './shared';

export const LINE_RECIPE_ERROR_CODES = Object.freeze( {
	MISSING_X_COLUMN: 'line-missing-x-column',
	MISSING_Y_COLUMN: 'line-missing-y-column',
	INVALID_VALUES: 'line-invalid-values',
	MISSING_SERIES_COLUMN: 'line-missing-series-column',
	MISSING_SERIES_VALUES: 'line-missing-series-values',
	DUPLICATE_X_SERIES: 'line-duplicate-x-series',
	TOO_MANY_SERIES: 'line-too-many-series',
	SPARKLINE_SINGLE_SERIES: 'sparkline-single-series',
	SPARKLINE_TOO_FEW_VALUES: 'sparkline-too-few-values',
} );

function hasSeriesEncoding( document ) {
	return Boolean( document?.encoding?.series );
}

function getConvertedRows( document, xColumn, yColumn, seriesColumn ) {
	return document.data.rows.map( ( row, index ) => ( {
		x: convertValue( row[ xColumn.id ], xColumn.type ),
		value: convertValue( row[ yColumn.id ], 'number' ),
		series: seriesColumn
			? String( row[ seriesColumn.id ] ?? '' ).trim()
			: null,
		index,
	} ) );
}

function isUsableRow( row, hasSeries ) {
	return (
		row.x !== null &&
		Number.isFinite( row.value ) &&
		( ! hasSeries || Boolean( row.series ) )
	);
}

function getComparableX( value ) {
	return value instanceof Date ? value.getTime() : value;
}

function sortRows( rows, xColumn, seriesDomain ) {
	const seriesRanks = new Map(
		seriesDomain.map( ( series, index ) => [ series, index ] )
	);
	const categoryDomain = uniqueInOrder( rows.map( ( row ) => row.x ) );
	const categoryRanks = new Map(
		categoryDomain.map( ( category, index ) => [ category, index ] )
	);

	return [ ...rows ].sort( ( first, second ) => {
		const seriesDifference =
			( seriesRanks.get( first.series ) ?? 0 ) -
			( seriesRanks.get( second.series ) ?? 0 );

		if ( seriesDifference ) {
			return seriesDifference;
		}

		if ( xColumn.type === 'string' ) {
			return (
				categoryRanks.get( first.x ) - categoryRanks.get( second.x ) ||
				first.index - second.index
			);
		}

		const firstX = getComparableX( first.x );
		const secondX = getComparableX( second.x );
		return firstX - secondX || first.index - second.index;
	} );
}

function getTooltip( row, document, xColumn, yColumn, hasSeries ) {
	const xValue = formatDimensionValue( row.x, document.formatting );
	const yValue = formatValue(
		row.value,
		document.content.unit,
		document.formatting
	);

	if ( hasSeries ) {
		return sprintf(
			/* translators: 1: series label, 2: X-axis label, 3: X value, 4: Y-axis label, 5: Y value. */
			__( '%1$s · %2$s: %3$s · %4$s: %5$s', 'chartquill' ),
			row.series,
			xColumn.label,
			xValue,
			yColumn.label,
			yValue
		);
	}

	return sprintf(
		/* translators: 1: X-axis label, 2: X value, 3: Y-axis label, 4: Y value. */
		__( '%1$s: %2$s · %3$s: %4$s', 'chartquill' ),
		xColumn.label,
		xValue,
		yColumn.label,
		yValue
	);
}

export function validateLineRecipe( document ) {
	const errors = [];
	const xColumn = getColumn( document, document?.encoding?.x );
	const yColumn = getColumn( document, document?.encoding?.y );
	const hasSeries = hasSeriesEncoding( document );
	const seriesColumn = hasSeries
		? getColumn( document, document.encoding.series )
		: null;

	if ( ! xColumn ) {
		errors.push( LINE_RECIPE_ERROR_CODES.MISSING_X_COLUMN );
	}

	if ( ! yColumn || yColumn.type !== 'number' ) {
		errors.push( LINE_RECIPE_ERROR_CODES.MISSING_Y_COLUMN );
	}

	if ( hasSeries && ! seriesColumn ) {
		errors.push( LINE_RECIPE_ERROR_CODES.MISSING_SERIES_COLUMN );
	}

	if ( ! xColumn || ! yColumn || yColumn.type !== 'number' ) {
		return errors;
	}

	const rows = getConvertedRows( document, xColumn, yColumn, seriesColumn );
	if ( document.recipe.options.mode === 'sparkline' ) {
		if ( rows.length < 2 ) {
			errors.push( LINE_RECIPE_ERROR_CODES.SPARKLINE_TOO_FEW_VALUES );
		}
		if ( hasSeries && getSeriesDomain( rows ).length > 1 ) {
			errors.push( LINE_RECIPE_ERROR_CODES.SPARKLINE_SINGLE_SERIES );
		}
	}

	if (
		! rows.length ||
		rows.some( ( row ) => ! isUsableRow( row, false ) )
	) {
		errors.push( LINE_RECIPE_ERROR_CODES.INVALID_VALUES );
	}

	if ( hasSeries && seriesColumn ) {
		if ( rows.some( ( row ) => ! row.series ) ) {
			errors.push( LINE_RECIPE_ERROR_CODES.MISSING_SERIES_VALUES );
		}

		if ( getSeriesDomain( rows ).length > 8 ) {
			errors.push( LINE_RECIPE_ERROR_CODES.TOO_MANY_SERIES );
		}
	}

	const keys = new Set();
	let hasDuplicate = false;

	rows.filter( ( row ) => isUsableRow( row, hasSeries ) ).forEach(
		( row ) => {
			const key = JSON.stringify( [
				getComparableX( row.x ),
				row.series || '',
			] );

			if ( keys.has( key ) ) {
				hasDuplicate = true;
			}

			keys.add( key );
		}
	);

	if ( hasDuplicate ) {
		errors.push( LINE_RECIPE_ERROR_CODES.DUPLICATE_X_SERIES );
	}

	return errors;
}

export function compileLineRecipe( {
	Plot,
	document,
	width = 640,
	fallbackAriaLabel = __( 'Chart', 'chartquill' ),
} ) {
	if (
		! [ 'line', 'sparkline' ].includes( document?.recipe?.options?.mode ) ||
		validateLineRecipe( document ).length
	) {
		return null;
	}

	const xColumn = getColumn( document, document.encoding.x );
	const yColumn = getColumn( document, document.encoding.y );
	const hasSeries = hasSeriesEncoding( document );
	const seriesColumn = hasSeries
		? getColumn( document, document.encoding.series )
		: null;
	const convertedRows = getConvertedRows(
		document,
		xColumn,
		yColumn,
		seriesColumn
	);
	const seriesDomain = hasSeries ? getSeriesDomain( convertedRows ) : [];
	const data = sortRows( convertedRows, xColumn, seriesDomain );
	const sparkline = document.recipe.options.mode === 'sparkline';
	const stroke = hasSeries ? 'series' : getAccentColor( document );
	const marks = [
		Plot.lineY( data, {
			x: 'x',
			y: 'value',
			z: hasSeries ? 'series' : null,
			stroke,
			curve: document.presentation.lineCurve,
			strokeWidth: getLineStrokeWidth( document.presentation ),
		} ),
	];
	const showPoints = document.recipe.options.showPoints !== false;

	if ( showPoints ) {
		marks.push(
			Plot.dot( data, {
				x: 'x',
				y: 'value',
				fill: stroke,
				stroke: 'var(--wp--preset--color--base, white)',
				r: getPointRadius( document.presentation ),
				title: ( row ) =>
					getTooltip( row, document, xColumn, yColumn, hasSeries ),
				tip: true,
			} )
		);
	}

	if ( ! sparkline && document.presentation.showValues ) {
		marks.push(
			Plot.text( data, {
				x: 'x',
				y: 'value',
				text: ( row ) =>
					formatValue(
						row.value,
						document.content.unit,
						document.formatting
					),
				dy: -10,
			} )
		);
	}

	const xOptions = {
		label: xColumn.label,
	};
	const margins = getResponsivePlotMargins( width, {
		showValues: document.presentation.showValues,
	} );

	if ( xColumn.type === 'string' ) {
		xOptions.domain = uniqueInOrder(
			convertedRows.map( ( row ) => row.x )
		);
		xOptions.tickFormat = getResponsiveCategoryTickFormatter( width );
	} else if ( xColumn.type === 'date' ) {
		xOptions.type = 'time';
	}

	return {
		width,
		height: 360,
		marginTop: margins.marginTop,
		marginRight: margins.marginRight,
		marginBottom: margins.marginBottom,
		marginLeft: margins.marginLeft,
		x: xOptions,
		y: {
			label: getValueAxisLabel( yColumn, document.content.unit ),
			grid: document.presentation.showGrid,
			nice: true,
		},
		color: hasSeries
			? getSeriesColorScale(
					seriesDomain,
					seriesColumn,
					getSeriesPalette( document, seriesDomain )
			  )
			: undefined,
		marks,
		chartquillValueDetails: data.map( ( row ) =>
			getTooltip( row, document, xColumn, yColumn, hasSeries )
		),
		chartquillLegend: hasSeries
			? getSeriesLegend(
					seriesDomain,
					seriesColumn,
					getSeriesPalette( document, seriesDomain )
			  )
			: null,
		...getChartAriaOptions( document, fallbackAriaLabel ),
		style: getChartStyle(),
		...( sparkline
			? {
					...getCompactPlotOptions( width ),
					x: { ...xOptions, axis: null },
					y: { axis: null, grid: false, nice: true },
					chartquillLegend: null,
			  }
			: {} ),
	};
}

function getModeExtension( recipe ) {
	return getRecipeModeExtension(
		'line',
		recipe?.version || 1,
		recipe?.options?.mode
	);
}

function compile( context ) {
	if (
		[ 'line', 'sparkline' ].includes(
			context.document?.recipe?.options?.mode
		)
	) {
		return compileLineRecipe( context );
	}

	return (
		getModeExtension( context.document?.recipe )?.compile( context ) || null
	);
}

function validate( document ) {
	const errors = validateLineRecipe( document );
	const extension = getModeExtension( document?.recipe );

	if ( typeof extension?.validate === 'function' ) {
		errors.push( ...extension.validate( document ) );
	}

	return errors;
}

export const lineRecipe = Object.freeze( {
	id: 'line',
	version: 1,
	supports: ( recipe ) =>
		[ 'line', 'sparkline' ].includes( recipe?.options?.mode ) ||
		hasRecipeModeExtension(
			'line',
			recipe?.version || 1,
			recipe?.options?.mode
		),
	compile,
	validate,
} );
