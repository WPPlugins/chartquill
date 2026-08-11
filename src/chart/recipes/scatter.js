import { __, sprintf } from '@wordpress/i18n';

import { getMarkIdentity } from '../mark-identity';
import { getPointRadius } from '../option-schemas';
import { resolveMarkColor } from '../presentation-extensions';
import {
	getRecipeModeExtension,
	hasRecipeModeExtension,
} from '../recipe-mode-extensions';
import { getResponsivePlotMargins } from '../responsive';
import {
	formatValue,
	getAccentColor,
	getChartAriaOptions,
	getChartStyle,
	getColumn,
	getSeriesDomain,
	getSeriesLegend,
	getSeriesPalette,
	getValueAxisLabel,
	toFiniteNumber,
} from './shared';

export const SCATTER_RECIPE_ERROR_CODES = Object.freeze( {
	MISSING_X_COLUMN: 'scatter-missing-x-column',
	MISSING_Y_COLUMN: 'scatter-missing-y-column',
	INVALID_VALUES: 'scatter-invalid-values',
	MISSING_SERIES_COLUMN: 'scatter-missing-series-column',
	MISSING_SERIES_VALUES: 'scatter-missing-series-values',
	TOO_MANY_SERIES: 'scatter-too-many-series',
} );

function hasSeriesEncoding( document ) {
	return Boolean( document?.encoding?.series );
}

function getConvertedRows( document, xColumn, yColumn, seriesColumn ) {
	return document.data.rows.map( ( row, index ) => ( {
		x: toFiniteNumber( row[ xColumn.id ] ),
		y: toFiniteNumber( row[ yColumn.id ] ),
		series: seriesColumn
			? String( row[ seriesColumn.id ] ?? '' ).trim()
			: null,
		markKey: getMarkIdentity( document, row, index )?.key || '',
		index,
	} ) );
}

export function validateScatterRecipe( document ) {
	const errors = [];
	const xColumn = getColumn( document, document?.encoding?.x );
	const yColumn = getColumn( document, document?.encoding?.y );
	const hasSeries = hasSeriesEncoding( document );
	const seriesColumn = hasSeries
		? getColumn( document, document.encoding.series )
		: null;

	if (
		! xColumn ||
		xColumn.type !== 'number' ||
		xColumn.id === yColumn?.id
	) {
		errors.push( SCATTER_RECIPE_ERROR_CODES.MISSING_X_COLUMN );
	}

	if ( ! yColumn || yColumn.type !== 'number' ) {
		errors.push( SCATTER_RECIPE_ERROR_CODES.MISSING_Y_COLUMN );
	}

	if ( hasSeries && ! seriesColumn ) {
		errors.push( SCATTER_RECIPE_ERROR_CODES.MISSING_SERIES_COLUMN );
	}

	if (
		! xColumn ||
		xColumn.type !== 'number' ||
		! yColumn ||
		yColumn.type !== 'number' ||
		xColumn.id === yColumn.id
	) {
		return errors;
	}

	const rows = getConvertedRows( document, xColumn, yColumn, seriesColumn );

	if (
		! rows.length ||
		rows.some(
			( row ) => ! Number.isFinite( row.x ) || ! Number.isFinite( row.y )
		)
	) {
		errors.push( SCATTER_RECIPE_ERROR_CODES.INVALID_VALUES );
	}

	if ( hasSeries && seriesColumn ) {
		if ( rows.some( ( row ) => ! row.series ) ) {
			errors.push( SCATTER_RECIPE_ERROR_CODES.MISSING_SERIES_VALUES );
		}

		if ( getSeriesDomain( rows ).length > 8 ) {
			errors.push( SCATTER_RECIPE_ERROR_CODES.TOO_MANY_SERIES );
		}
	}

	return errors;
}

function getTooltip( row, document, xColumn, yColumn, hasSeries ) {
	const xValue = formatValue( row.x, '', document.formatting );
	const yValue = formatValue(
		row.y,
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

export function compileScatterRecipe( {
	Plot,
	document,
	width = 640,
	fallbackAriaLabel = __( 'Chart', 'chartquill' ),
} ) {
	if (
		document?.recipe?.options?.mode !== 'points' ||
		validateScatterRecipe( document ).length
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
	const palette = getSeriesPalette( document, seriesDomain );
	const colorBySeries = new Map(
		seriesDomain.map( ( series, index ) => [ series, palette[ index ] ] )
	);
	const seriesRanks = new Map(
		seriesDomain.map( ( series, index ) => [ series, index ] )
	);
	const data = [ ...convertedRows ].sort(
		( first, second ) =>
			( seriesRanks.get( first.series ) ?? 0 ) -
				( seriesRanks.get( second.series ) ?? 0 ) ||
			first.x - second.x ||
			first.index - second.index
	);
	const fill = ( row ) =>
		resolveMarkColor(
			document,
			{ key: row.markKey, value: row.y },
			hasSeries
				? colorBySeries.get( row.series )
				: getAccentColor( document )
		);
	const marks = [
		Plot.dot( data, {
			x: 'x',
			y: 'y',
			fill,
			symbol: hasSeries ? 'series' : 'circle',
			stroke: 'var(--wp--preset--color--base, white)',
			r: getPointRadius( document.presentation ),
			fillOpacity: 0.82,
			title: ( row ) =>
				getTooltip( row, document, xColumn, yColumn, hasSeries ),
			tip: true,
		} ),
	];

	if ( document.presentation.showValues ) {
		marks.push(
			Plot.text( data, {
				x: 'x',
				y: 'y',
				text: ( row ) =>
					formatValue(
						row.y,
						document.content.unit,
						document.formatting
					),
				dy: -11,
			} )
		);
	}

	const margins = getResponsivePlotMargins( width, {
		showValues: document.presentation.showValues,
	} );

	return {
		width,
		height: 360,
		marginTop: margins.marginTop,
		marginRight: margins.marginRight,
		marginBottom: margins.marginBottom,
		marginLeft: margins.marginLeft,
		x: {
			label: xColumn.label,
			grid: document.presentation.showGrid,
			nice: true,
		},
		y: {
			label: getValueAxisLabel( yColumn, document.content.unit ),
			grid: document.presentation.showGrid,
			nice: true,
		},
		color: hasSeries ? { type: 'identity' } : undefined,
		marks,
		chartquillValueDetails: data.map( ( row ) =>
			getTooltip( row, document, xColumn, yColumn, hasSeries )
		),
		chartquillLegend: hasSeries
			? getSeriesLegend( seriesDomain, seriesColumn, palette )
			: null,
		...getChartAriaOptions( document, fallbackAriaLabel ),
		style: getChartStyle(),
	};
}

function getModeExtension( recipe ) {
	return getRecipeModeExtension(
		'scatter',
		recipe?.version || 1,
		recipe?.options?.mode
	);
}

function compile( context ) {
	if ( context.document?.recipe?.options?.mode === 'points' ) {
		return compileScatterRecipe( context );
	}

	return (
		getModeExtension( context.document?.recipe )?.compile( context ) || null
	);
}

function validate( document ) {
	const errors = validateScatterRecipe( document );
	const extension = getModeExtension( document?.recipe );

	if ( typeof extension?.validate === 'function' ) {
		errors.push( ...extension.validate( document ) );
	}

	return errors;
}

export const scatterRecipe = Object.freeze( {
	id: 'scatter',
	version: 1,
	supports: ( recipe ) =>
		recipe?.options?.mode === 'points' ||
		hasRecipeModeExtension(
			'scatter',
			recipe?.version || 1,
			recipe?.options?.mode
		),
	compile,
	validate,
} );
