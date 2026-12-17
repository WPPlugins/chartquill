import { __, sprintf } from '@wordpress/i18n';

import { getMarkIdentity } from '../mark-identity';
import { getBarInsets, getBarRadius, getPointRadius } from '../option-schemas';
import { resolveMarkColor } from '../presentation-extensions';
import {
	getRecipeModeExtension,
	hasRecipeModeExtension,
} from '../recipe-mode-extensions';
import {
	getResponsiveCategoryTickFormatter,
	getResponsivePlotMargins,
} from '../responsive';
import {
	formatPercentage,
	formatValue as formatSharedValue,
	getSeriesPalette,
	sortRowsByCategory,
} from './shared';

export const BAR_RECIPE_ERROR_CODES = Object.freeze( {
	MISSING_CATEGORY_VALUES: 'missing-category-values',
	INVALID_VALUES: 'bar-invalid-values',
	MISSING_SERIES_COLUMN: 'missing-series-column',
	MISSING_SERIES_VALUES: 'missing-series-values',
	DUPLICATE_SERIES_CATEGORY: 'duplicate-series-category',
	TOO_MANY_SERIES: 'too-many-series',
	NEGATIVE_VALUES: 'negative-values',
	NO_POSITIVE_VALUES: 'no-positive-values',
	ZERO_CATEGORY_TOTAL: 'zero-category-total',
} );

function getColumn( document, id ) {
	return document.data.columns.find( ( column ) => column.id === id );
}

function convertValue( value, type ) {
	if ( type === 'number' ) {
		const stringValue = String( value ?? '' ).trim();

		if ( ! stringValue ) {
			return null;
		}

		const number = Number( stringValue.replace( /,/g, '' ) );
		return Number.isFinite( number ) ? number : null;
	}

	if ( type === 'date' ) {
		const date = new Date( value );
		return Number.isNaN( date.getTime() ) ? null : date;
	}

	return String( value ?? '' );
}

function formatValue( value, unit, formatting ) {
	return formatSharedValue( value, unit, formatting );
}

function getValueAxisLabel( column, unit ) {
	return unit
		? sprintf(
				/* translators: 1: value column label, 2: unit label. */
				__( '%1$s (%2$s)', 'chartquill' ),
				column.label,
				unit
		  )
		: column.label;
}

function getBarColor( document ) {
	return document.appearance.color || 'currentColor';
}

function getSingleTooltip( row, document ) {
	return sprintf(
		/* translators: 1: label, 2: formatted value. */
		__( '%1$s: %2$s', 'chartquill' ),
		row.category,
		formatValue( row.value, document.content.unit, document.formatting )
	);
}

function getGroupedTooltip( row, document ) {
	return sprintf(
		/* translators: 1: first label, 2: second label, 3: formatted value. */
		__( '%1$s · %2$s: %3$s', 'chartquill' ),
		row.category,
		row.series,
		formatValue( row.value, document.content.unit, document.formatting )
	);
}

function getFunnelTooltip( row, document, firstValue ) {
	return sprintf(
		/* translators: 1: stage label, 2: formatted stage value, 3: percentage of the first stage. */
		__( '%1$s: %2$s · %3$s of first stage', 'chartquill' ),
		row.category,
		formatValue( row.value, document.content.unit, document.formatting ),
		formatPercentage( row.value / firstValue )
	);
}

function getGroupedColorScale( seriesDomain, seriesColumn, palette ) {
	return {
		type: 'ordinal',
		domain: seriesDomain,
		range: palette,
		label: seriesColumn.label,
	};
}

function getGroupedLegend( seriesDomain, seriesColumn, palette ) {
	return {
		label: seriesColumn.label,
		items: seriesDomain.map( ( label, index ) => ( {
			label,
			color: palette[ index % palette.length ],
		} ) ),
	};
}

function compileVertical( {
	Plot,
	document,
	data,
	xColumn,
	yColumn,
	seriesColumn,
	seriesDomain,
	seriesPalette,
	width,
} ) {
	const mode = document.recipe.options.mode;
	const isGrouped = mode === 'grouped';
	const margins = getResponsivePlotMargins( width, {
		showValues: document.presentation.showValues,
	} );
	const categoryTickFormat = getResponsiveCategoryTickFormatter( width );
	const barPresentation = {
		...getBarInsets( document.presentation ),
		rx: getBarRadius( document.presentation ),
	};
	const barOptions = isGrouped
		? {
				...barPresentation,
				fx: 'category',
				x: 'series',
				y: 'value',
				fill: 'series',
				title: ( row ) => getGroupedTooltip( row, document ),
				tip: true,
		  }
		: {
				...barPresentation,
				x: 'category',
				y: 'value',
				fill: ( row ) =>
					resolveMarkColor(
						document,
						{ key: row.markKey, value: row.value },
						getBarColor( document )
					),
				title: ( row ) => getSingleTooltip( row, document ),
				tip: true,
		  };
	const marks = [ Plot.barY( data, barOptions ), Plot.ruleY( [ 0 ] ) ];

	if ( document.presentation.showValues ) {
		const textOptions = {
			x: isGrouped ? 'series' : 'category',
			y: 'value',
			text: ( row ) =>
				formatValue(
					row.value,
					document.content.unit,
					document.formatting
				),
			dy: -8,
		};

		if ( isGrouped ) {
			textOptions.fx = 'category';
		}

		marks.push( Plot.text( data, textOptions ) );
	}

	const options = {
		width,
		height: isGrouped ? 380 : 360,
		marginTop: margins.marginTop,
		marginRight: margins.marginRight,
		marginBottom: margins.marginBottom,
		marginLeft: margins.marginLeft,
		x: {
			label: xColumn.label,
			tickFormat: isGrouped ? undefined : categoryTickFormat,
		},
		y: {
			label: getValueAxisLabel( yColumn, document.content.unit ),
			grid: document.presentation.showGrid,
			nice: true,
			zero: true,
		},
		marks,
	};

	if ( isGrouped ) {
		options.fx = {
			label: xColumn.label,
			padding: 0.1,
			tickFormat: categoryTickFormat,
		};
		options.x = {
			axis: null,
			padding: 0.15,
		};
		options.color = getGroupedColorScale(
			seriesDomain,
			seriesColumn,
			seriesPalette
		);
	}

	return options;
}

function compileHorizontal( {
	Plot,
	document,
	data,
	xColumn,
	yColumn,
	seriesColumn,
	seriesDomain,
	seriesPalette,
	width,
} ) {
	const mode = document.recipe.options.mode;
	const isGrouped = mode === 'grouped';
	const isDot = mode === 'dot';
	const isLollipop = mode === 'lollipop';
	const longestCategory = data.reduce(
		( longest, row ) => Math.max( longest, String( row.category ).length ),
		0
	);
	const categoryCount = new Set( data.map( ( row ) => row.category ) ).size;
	const margins = getResponsivePlotMargins( width, {
		horizontal: true,
		longestLabel: longestCategory,
		showValues: document.presentation.showValues,
	} );
	const categoryTickFormat = getResponsiveCategoryTickFormatter( width );
	const barPresentation = {
		...getBarInsets( document.presentation ),
		rx: getBarRadius( document.presentation ),
	};
	const barOptions = isGrouped
		? {
				...barPresentation,
				fy: 'category',
				y: 'series',
				x: 'value',
				fill: 'series',
				title: ( row ) => getGroupedTooltip( row, document ),
				tip: true,
		  }
		: {
				...barPresentation,
				x: 'value',
				y: 'category',
				fill: ( row ) =>
					resolveMarkColor(
						document,
						{ key: row.markKey, value: row.value },
						getBarColor( document )
					),
				title: ( row ) => getSingleTooltip( row, document ),
				tip: true,
		  };
	let marks;

	if ( isDot || isLollipop ) {
		const pointOptions = {
			x: 'value',
			y: 'category',
			r: getPointRadius( document.presentation ),
			fill: ( row ) =>
				resolveMarkColor(
					document,
					{ key: row.markKey, value: row.value },
					getBarColor( document )
				),
			title: ( row ) => getSingleTooltip( row, document ),
			tip: true,
		};

		marks = [];

		if ( isLollipop ) {
			marks.push(
				Plot.ruleY( data, {
					y: 'category',
					x1: 0,
					x2: 'value',
					stroke: pointOptions.fill,
					strokeWidth: 2,
				} )
			);
		}

		marks.push( Plot.dot( data, pointOptions ), Plot.ruleX( [ 0 ] ) );
	} else {
		marks = [ Plot.barX( data, barOptions ), Plot.ruleX( [ 0 ] ) ];
	}

	if ( document.presentation.showValues ) {
		const textOptions = {
			x: 'value',
			y: isGrouped ? 'series' : 'category',
			text: ( row ) =>
				formatValue(
					row.value,
					document.content.unit,
					document.formatting
				),
			dx: 6,
			textAnchor: 'start',
		};

		if ( isGrouped ) {
			textOptions.fy = 'category';
		}

		marks.push( Plot.text( data, textOptions ) );
	}

	const options = {
		width,
		height: isGrouped
			? Math.max(
					320,
					Math.min(
						900,
						categoryCount *
							Math.max( 42, seriesDomain.length * 18 + 18 ) +
							120
					)
			  )
			: Math.max( 280, Math.min( 720, data.length * 34 + 96 ) ),
		marginTop: margins.marginTop,
		marginRight: margins.marginRight,
		marginBottom: margins.marginBottom,
		marginLeft: margins.marginLeft,
		x: {
			label: getValueAxisLabel( yColumn, document.content.unit ),
			grid: document.presentation.showGrid,
			nice: true,
			zero: true,
		},
		y: {
			label: xColumn.label,
			tickFormat: isGrouped ? undefined : categoryTickFormat,
		},
		marks,
	};

	if ( isGrouped ) {
		options.fy = {
			label: xColumn.label,
			padding: 0.1,
			tickFormat: categoryTickFormat,
		};
		options.y = {
			axis: null,
			padding: 0.15,
		};
		options.color = getGroupedColorScale(
			seriesDomain,
			seriesColumn,
			seriesPalette
		);
	}

	return options;
}

function compileFunnel( { Plot, document, data, xColumn, width } ) {
	const maximumValue = Math.max( ...data.map( ( row ) => row.value ) );
	const firstValue = data[ 0 ].value;
	const longestCategory = data.reduce(
		( longest, row ) => Math.max( longest, String( row.category ).length ),
		0
	);
	const margins = getResponsivePlotMargins( width, {
		horizontal: true,
		longestLabel: longestCategory,
	} );
	const marks = [
		Plot.barX( data, {
			x1: ( row ) => -row.value / 2,
			x2: ( row ) => row.value / 2,
			y: 'category',
			fill: ( row ) =>
				resolveMarkColor(
					document,
					{ key: row.markKey, value: row.value },
					getBarColor( document )
				),
			fillOpacity: ( row ) => 0.56 + 0.44 * ( row.value / maximumValue ),
			insetTop: 2,
			insetBottom: 2,
			rx: getBarRadius( document.presentation ),
			title: ( row ) => getFunnelTooltip( row, document, firstValue ),
			tip: true,
		} ),
	];

	if ( document.presentation.showValues ) {
		marks.push(
			Plot.text( data, {
				x: 0,
				y: 'category',
				text: ( row ) =>
					sprintf(
						/* translators: 1: formatted stage value, 2: percentage of the first stage. */
						__( '%1$s · %2$s', 'chartquill' ),
						formatValue(
							row.value,
							document.content.unit,
							document.formatting
						),
						formatPercentage( row.value / firstValue )
					),
				fill: 'white',
				fontWeight: 700,
			} )
		);
	}

	return {
		width,
		height: Math.max( 280, Math.min( 620, data.length * 58 + 92 ) ),
		marginTop: margins.marginTop,
		marginRight: 24,
		marginBottom: 28,
		marginLeft: margins.marginLeft,
		x: {
			axis: null,
			domain: [ -maximumValue / 2, maximumValue / 2 ],
		},
		y: {
			label: xColumn.label,
			domain: data.map( ( row ) => row.category ),
		},
		marks,
	};
}

export function validateBarRecipe( document ) {
	const errors = [];
	const isMultiSeries = [
		'grouped',
		'stacked',
		'normalized',
		'diverging',
		'dumbbell',
	].includes( document?.recipe?.options?.mode );
	const categoryColumn = getColumn( document, document?.encoding?.x );
	const valueColumn = getColumn( document, document?.encoding?.y );

	if (
		categoryColumn &&
		document.data.rows.some(
			( row ) => ! String( row[ categoryColumn.id ] ?? '' ).trim()
		)
	) {
		errors.push( BAR_RECIPE_ERROR_CODES.MISSING_CATEGORY_VALUES );
	}

	if (
		valueColumn?.type === 'number' &&
		document.data.rows.some(
			( row ) =>
				! Number.isFinite(
					convertValue( row[ valueColumn.id ], valueColumn.type )
				)
		)
	) {
		errors.push( BAR_RECIPE_ERROR_CODES.INVALID_VALUES );
	}

	if ( isMultiSeries ) {
		const seriesColumn = getColumn( document, document?.encoding?.series );

		if ( ! seriesColumn ) {
			errors.push( BAR_RECIPE_ERROR_CODES.MISSING_SERIES_COLUMN );
		} else {
			const keys = new Set();
			const seriesValues = new Set();
			let hasMissingSeries = false;
			let hasDuplicate = false;

			document.data.rows.forEach( ( row ) => {
				const seriesValue = String(
					row[ seriesColumn.id ] ?? ''
				).trim();

				if ( ! seriesValue ) {
					hasMissingSeries = true;
					return;
				}

				seriesValues.add( seriesValue );
				const categoryValue = String(
					row[ document.encoding.x ] ?? ''
				);
				const key = JSON.stringify( [ categoryValue, seriesValue ] );

				if ( keys.has( key ) ) {
					hasDuplicate = true;
				}

				keys.add( key );
			} );

			if ( hasMissingSeries ) {
				errors.push( BAR_RECIPE_ERROR_CODES.MISSING_SERIES_VALUES );
			}

			if ( hasDuplicate ) {
				errors.push( BAR_RECIPE_ERROR_CODES.DUPLICATE_SERIES_CATEGORY );
			}

			if ( seriesValues.size > 8 ) {
				errors.push( BAR_RECIPE_ERROR_CODES.TOO_MANY_SERIES );
			}
		}
	}

	if (
		[ 'stacked', 'normalized', 'funnel' ].includes(
			document?.recipe?.options?.mode
		) &&
		valueColumn?.type === 'number'
	) {
		const values = document.data.rows
			.map( ( row ) => Number( row[ valueColumn.id ] ) )
			.filter( Number.isFinite );

		if ( values.some( ( value ) => value < 0 ) ) {
			errors.push( BAR_RECIPE_ERROR_CODES.NEGATIVE_VALUES );
		}

		if ( values.length && ! values.some( ( value ) => value > 0 ) ) {
			errors.push( BAR_RECIPE_ERROR_CODES.NO_POSITIVE_VALUES );
		}

		if ( document.recipe.options.mode === 'normalized' && categoryColumn ) {
			const totals = new Map();

			document.data.rows.forEach( ( row ) => {
				const category = String( row[ categoryColumn.id ] ?? '' );
				const value = Number( row[ valueColumn.id ] );
				totals.set( category, ( totals.get( category ) || 0 ) + value );
			} );

			if (
				Array.from( totals.values() ).some( ( total ) => total <= 0 )
			) {
				errors.push( BAR_RECIPE_ERROR_CODES.ZERO_CATEGORY_TOTAL );
			}
		}
	}

	return errors;
}

export function compileBarRecipe( {
	Plot,
	document,
	width = 640,
	fallbackAriaLabel = __( 'Chart', 'chartquill' ),
} ) {
	if ( validateBarRecipe( document ).length ) {
		return null;
	}

	const xColumn = getColumn( document, document.encoding.x );
	const yColumn = getColumn( document, document.encoding.y );
	const isGrouped = document.recipe.options.mode === 'grouped';
	const seriesColumn = isGrouped
		? getColumn( document, document.encoding.series )
		: null;

	if ( ! xColumn || ! yColumn || ( isGrouped && ! seriesColumn ) ) {
		return null;
	}

	const convertedData = document.data.rows
		.map( ( row, index ) => ( {
			category: convertValue( row[ xColumn.id ], xColumn.type ),
			value: convertValue( row[ yColumn.id ], yColumn.type ),
			markKey: getMarkIdentity( document, row, index )?.key || '',
			series: isGrouped
				? String( row[ seriesColumn.id ] ?? '' ).trim()
				: null,
		} ) )
		.filter(
			( row ) =>
				row.category !== null &&
				Number.isFinite( row.value ) &&
				( ! isGrouped || row.series )
		);
	const data =
		document.recipe.options.mode === 'funnel'
			? convertedData
			: sortRowsByCategory( convertedData, document );

	if ( ! data.length ) {
		return null;
	}

	const seriesDomain = isGrouped
		? Array.from( new Set( data.map( ( row ) => row.series ) ) )
		: [];
	const orientationOptions = {
		Plot,
		document,
		data,
		xColumn,
		yColumn,
		seriesPalette: getSeriesPalette( document, seriesDomain ),
		seriesColumn,
		seriesDomain,
		width,
	};
	let plotOptions;

	if ( document.recipe.options.mode === 'funnel' ) {
		plotOptions = compileFunnel( orientationOptions );
	} else if ( document.recipe.options.orientation === 'horizontal' ) {
		plotOptions = compileHorizontal( orientationOptions );
	} else {
		plotOptions = compileVertical( orientationOptions );
	}
	let valueDetails;
	if ( document.recipe.options.mode === 'funnel' ) {
		valueDetails = data.map( ( row ) =>
			getFunnelTooltip( row, document, data[ 0 ].value )
		);
	} else if ( isGrouped ) {
		valueDetails = data.map( ( row ) =>
			getGroupedTooltip( row, document )
		);
	} else {
		valueDetails = data.map( ( row ) => getSingleTooltip( row, document ) );
	}

	return {
		...plotOptions,
		chartquillValueDetails: valueDetails,
		chartquillLegend: isGrouped
			? getGroupedLegend(
					seriesDomain,
					seriesColumn,
					getSeriesPalette( document, seriesDomain )
			  )
			: null,
		ariaLabel: document.content.title || fallbackAriaLabel,
		ariaDescription: document.content.summary || undefined,
		style: {
			background: 'transparent',
			color: 'currentColor',
			fontFamily: 'inherit',
			fontSize: 12,
		},
	};
}

function getModeExtension( recipe ) {
	return getRecipeModeExtension(
		'bar',
		recipe?.version || 1,
		recipe?.options?.mode
	);
}

function compile( context ) {
	if (
		[ 'single', 'grouped', 'dot', 'lollipop', 'funnel' ].includes(
			context.document?.recipe?.options?.mode
		)
	) {
		return compileBarRecipe( context );
	}

	return (
		getModeExtension( context.document?.recipe )?.compile( context ) || null
	);
}

function validate( document ) {
	const errors = validateBarRecipe( document );
	const extension = getModeExtension( document?.recipe );

	if ( typeof extension?.validate === 'function' ) {
		errors.push( ...extension.validate( document ) );
	}

	return errors;
}

export const barRecipe = Object.freeze( {
	id: 'bar',
	version: 1,
	supports: ( recipe ) =>
		[ 'vertical', 'horizontal' ].includes( recipe.options.orientation ) &&
		( ! [ 'dot', 'lollipop', 'funnel' ].includes( recipe.options.mode ) ||
			recipe.options.orientation === 'horizontal' ) &&
		( [ 'single', 'grouped', 'dot', 'lollipop', 'funnel' ].includes(
			recipe.options.mode
		) ||
			hasRecipeModeExtension(
				'bar',
				recipe?.version || 1,
				recipe.options.mode
			) ),
	compile,
	validate,
} );
