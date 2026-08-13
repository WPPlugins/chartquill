import { __, sprintf } from '@wordpress/i18n';

import {
	getRecipeModeExtension,
	hasRecipeModeExtension,
} from '../recipe-mode-extensions';
import {
	formatPercentage,
	formatValue,
	getChartAriaOptions,
	getColumn,
	getSeriesLegend,
	getSeriesPalette,
	sortRowsByCategory,
	toFiniteNumber,
} from './shared';

export const PIE_RECIPE_ERROR_CODES = Object.freeze( {
	MISSING_CATEGORY_COLUMN: 'pie-missing-category-column',
	MISSING_VALUE_COLUMN: 'pie-missing-value-column',
	BLANK_CATEGORY: 'pie-blank-category',
	DUPLICATE_CATEGORY: 'pie-duplicate-category',
	INVALID_VALUE: 'pie-invalid-value',
	NEGATIVE_VALUE: 'pie-negative-value',
	NONPOSITIVE_TOTAL: 'pie-nonpositive-total',
	TOO_MANY_SLICES: 'pie-too-many-slices',
} );

function getConvertedRows( document, categoryColumn, valueColumn ) {
	return document.data.rows.map( ( row, index ) => ( {
		category: String( row[ categoryColumn.id ] ?? '' ).trim(),
		value: toFiniteNumber( row[ valueColumn.id ] ),
		index,
	} ) );
}

export function validatePieRecipe( document ) {
	const errors = [];
	const categoryColumn = getColumn( document, document?.encoding?.x );
	const valueColumn = getColumn( document, document?.encoding?.y );

	if ( ! categoryColumn ) {
		errors.push( PIE_RECIPE_ERROR_CODES.MISSING_CATEGORY_COLUMN );
	}

	if ( ! valueColumn || valueColumn.type !== 'number' ) {
		errors.push( PIE_RECIPE_ERROR_CODES.MISSING_VALUE_COLUMN );
	}

	if ( ! categoryColumn || ! valueColumn || valueColumn.type !== 'number' ) {
		return errors;
	}

	const rows = getConvertedRows( document, categoryColumn, valueColumn );
	const populatedCategories = rows
		.map( ( row ) => row.category )
		.filter( Boolean );
	const uniqueCategories = new Set( populatedCategories );

	if ( rows.some( ( row ) => ! row.category ) ) {
		errors.push( PIE_RECIPE_ERROR_CODES.BLANK_CATEGORY );
	}

	if ( uniqueCategories.size !== populatedCategories.length ) {
		errors.push( PIE_RECIPE_ERROR_CODES.DUPLICATE_CATEGORY );
	}

	if ( ! rows.length || rows.some( ( row ) => row.value === null ) ) {
		errors.push( PIE_RECIPE_ERROR_CODES.INVALID_VALUE );
	}

	if ( rows.some( ( row ) => row.value !== null && row.value < 0 ) ) {
		errors.push( PIE_RECIPE_ERROR_CODES.NEGATIVE_VALUE );
	}

	const nonnegativeRows = rows.filter(
		( row ) => row.value !== null && row.value >= 0
	);
	const total = nonnegativeRows.reduce( ( sum, row ) => sum + row.value, 0 );

	if ( total <= 0 ) {
		errors.push( PIE_RECIPE_ERROR_CODES.NONPOSITIVE_TOTAL );
	}

	if ( nonnegativeRows.filter( ( row ) => row.value > 0 ).length > 8 ) {
		errors.push( PIE_RECIPE_ERROR_CODES.TOO_MANY_SLICES );
	}

	return errors;
}

export function compilePieRecipe( {
	document,
	width = 640,
	fallbackAriaLabel = __( 'Chart', 'chartquill' ),
} ) {
	if (
		document?.recipe?.options?.mode !== 'pie' ||
		validatePieRecipe( document ).length
	) {
		return null;
	}

	const categoryColumn = getColumn( document, document.encoding.x );
	const valueColumn = getColumn( document, document.encoding.y );
	const convertedData = getConvertedRows(
		document,
		categoryColumn,
		valueColumn
	).filter( ( row ) => row.value > 0 );
	const data = sortRowsByCategory( convertedData, document );
	const seriesDomain = data.map( ( row ) => row.category );
	const seriesPalette = getSeriesPalette( document, seriesDomain );
	const total = data.reduce( ( sum, row ) => sum + row.value, 0 );
	const height = Math.max( 280, Math.min( 420, width ) );
	const slices = data.map( ( row, index ) => {
		const percentage = row.value / total;

		return {
			category: row.category,
			value: row.value,
			percentage,
			color: seriesPalette[ index % seriesPalette.length ],
			formattedValue: formatValue(
				row.value,
				document.content.unit,
				document.formatting
			),
			formattedPercentage: formatPercentage( percentage ),
			tooltip: sprintf(
				/* translators: 1: category label, 2: formatted value, 3: percentage. */
				__( '%1$s: %2$s (%3$s)', 'chartquill' ),
				row.category,
				formatValue(
					row.value,
					document.content.unit,
					document.formatting
				),
				formatPercentage( percentage )
			),
		};
	} );

	return {
		renderer: 'radial',
		chartquillValueDetails: slices.map( ( slice ) => slice.tooltip ),
		model: {
			slices,
			total,
			innerRadiusRatio: 0,
			showCenterTotal: false,
			showValues: document.presentation.showValues,
			labelStyle: document.presentation.pieLabelStyle,
			width,
			height,
		},
		chartquillLegend: getSeriesLegend(
			seriesDomain,
			categoryColumn,
			seriesPalette
		),
		...getChartAriaOptions( document, fallbackAriaLabel ),
	};
}

function getModeExtension( recipe ) {
	return getRecipeModeExtension(
		'pie',
		recipe?.version || 1,
		recipe?.options?.mode
	);
}

function compile( context ) {
	if ( context.document?.recipe?.options?.mode === 'pie' ) {
		return compilePieRecipe( context );
	}

	return (
		getModeExtension( context.document?.recipe )?.compile( context ) || null
	);
}

function validate( document ) {
	const errors = validatePieRecipe( document );
	const extension = getModeExtension( document?.recipe );

	if ( typeof extension?.validate === 'function' ) {
		errors.push( ...extension.validate( document ) );
	}

	return errors;
}

export const pieRecipe = Object.freeze( {
	id: 'pie',
	version: 1,
	supports: ( recipe ) =>
		recipe?.options?.mode === 'pie' ||
		hasRecipeModeExtension(
			'pie',
			recipe?.version || 1,
			recipe?.options?.mode
		),
	compile,
	validate,
} );
