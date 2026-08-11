import { __, sprintf } from '@wordpress/i18n';

import { getChartHeight, getTickCount } from '../option-schemas';
import {
	formatValue,
	getChartAriaOptions,
	getChartStyle,
	getColumn,
	toFiniteNumber,
} from './shared';

export const HEATMAP_RECIPE_ERROR_CODES = Object.freeze( {
	MISSING_X_COLUMN: 'heatmap-missing-x-column',
	MISSING_Y_COLUMN: 'heatmap-missing-y-column',
	MISSING_VALUE_COLUMN: 'heatmap-missing-value-column',
	INVALID_VALUES: 'heatmap-invalid-values',
	DUPLICATE_CELL: 'heatmap-duplicate-cell',
} );

function getConvertedRows( document, xColumn, yColumn, valueColumn ) {
	return document.data.rows.map( ( row ) => ( {
		x: String( row[ xColumn.id ] ?? '' ).trim(),
		y: String( row[ yColumn.id ] ?? '' ).trim(),
		value: toFiniteNumber( row[ valueColumn.id ] ),
	} ) );
}

export function validateHeatmapRecipe( document ) {
	const errors = [];
	const xColumn = getColumn( document, document?.encoding?.x );
	const yColumn = getColumn( document, document?.encoding?.y );
	const valueColumn = getColumn( document, document?.encoding?.color );

	if ( ! xColumn ) {
		errors.push( HEATMAP_RECIPE_ERROR_CODES.MISSING_X_COLUMN );
	}
	if ( ! yColumn || yColumn.id === xColumn?.id ) {
		errors.push( HEATMAP_RECIPE_ERROR_CODES.MISSING_Y_COLUMN );
	}
	if ( ! valueColumn || valueColumn.type !== 'number' ) {
		errors.push( HEATMAP_RECIPE_ERROR_CODES.MISSING_VALUE_COLUMN );
	}
	if ( ! xColumn || ! yColumn || ! valueColumn ) {
		return errors;
	}

	const rows = getConvertedRows( document, xColumn, yColumn, valueColumn );
	if (
		! rows.length ||
		rows.some( ( row ) => ! row.x || ! row.y || row.value === null )
	) {
		errors.push( HEATMAP_RECIPE_ERROR_CODES.INVALID_VALUES );
	}

	const cellKeys = rows.map( ( row ) => `${ row.x }\u0000${ row.y }` );
	if ( new Set( cellKeys ).size !== cellKeys.length ) {
		errors.push( HEATMAP_RECIPE_ERROR_CODES.DUPLICATE_CELL );
	}

	return errors;
}

export function compileHeatmapRecipe( {
	Plot,
	document,
	width = 640,
	fallbackAriaLabel = __( 'Chart', 'chartquill' ),
} ) {
	if (
		document?.recipe?.options?.mode !== 'heatmap' ||
		validateHeatmapRecipe( document ).length
	) {
		return null;
	}

	const xColumn = getColumn( document, document.encoding.x );
	const yColumn = getColumn( document, document.encoding.y );
	const valueColumn = getColumn( document, document.encoding.color );
	const data = getConvertedRows(
		document,
		xColumn,
		yColumn,
		valueColumn
	).map( ( row ) => ( {
		...row,
		formattedValue: formatValue(
			row.value,
			document.content.unit,
			document.formatting
		),
	} ) );
	const getTooltip = ( row ) =>
		sprintf(
			/* translators: 1: first label, 2: second label, 3: formatted value. */
			__( '%1$s · %2$s: %3$s', 'chartquill' ),
			row.x,
			row.y,
			row.formattedValue
		);
	const marks = [
		Plot.cell( data, {
			x: 'x',
			y: 'y',
			fill: 'value',
			inset: 0.75,
			tip: true,
			title: getTooltip,
		} ),
	];

	if ( document.transforms.heatmap.showCellValues ) {
		marks.push(
			Plot.text( data, {
				x: 'x',
				y: 'y',
				text: 'formattedValue',
				fill: 'currentColor',
				fontSize: 11,
			} )
		);
	}

	return {
		width,
		height: getChartHeight( document.presentation, 360 ),
		marginLeft: 72,
		x: {
			label: xColumn.label,
			ticks: getTickCount( document.scales.x.tickDensity ),
		},
		y: {
			label: yColumn.label,
			ticks: getTickCount( document.scales.y.tickDensity ),
		},
		color: {
			label: valueColumn.label,
			scheme: document.scales.color.scheme,
			reverse: document.scales.color.reverse,
			legend: true,
			...( Number.isFinite( document.scales.color.midpoint )
				? { pivot: document.scales.color.midpoint }
				: {} ),
		},
		marks,
		chartquillValueDetails: data.map( getTooltip ),
		...getChartAriaOptions( document, fallbackAriaLabel ),
		style: getChartStyle(),
	};
}

export const heatmapRecipe = Object.freeze( {
	id: 'heatmap',
	version: 1,
	supports: ( recipe ) => recipe.options.mode === 'heatmap',
	compile: compileHeatmapRecipe,
	validate: validateHeatmapRecipe,
} );
