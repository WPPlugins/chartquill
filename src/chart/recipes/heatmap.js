import { __, sprintf } from '@wordpress/i18n';

import { getChartHeight, getTickCount } from '../option-schemas';
import {
	getRecipeModeExtension,
	hasRecipeModeExtension,
} from '../recipe-mode-extensions';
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

// Keep numbers readable across sequential, reversed and diverging palettes.
const cellLabelStyle = {
	fill: '#15253b',
	stroke: '#fff',
	strokeWidth: 2.5,
	strokeLinejoin: 'round',
	paintOrder: 'stroke',
};

function getConvertedRows( document, xColumn, yColumn, valueColumn ) {
	return document.data.rows.map( ( row ) => ( {
		x: String( row[ xColumn.id ] ?? '' ).trim(),
		y: String( row[ yColumn.id ] ?? '' ).trim(),
		value: toFiniteNumber( row[ valueColumn.id ] ),
	} ) );
}

function parseCalendarDate( value ) {
	const match = String( value ?? '' )
		.trim()
		.match( /^(\d{4})-(\d{2})-(\d{2})$/ );
	const date = match
		? new Date(
				Date.UTC(
					Number( match[ 1 ] ),
					Number( match[ 2 ] ) - 1,
					Number( match[ 3 ] )
				)
		  )
		: new Date( value );

	return Number.isNaN( date.getTime() ) ? null : date;
}

function getCalendarRows( document, dateColumn, valueColumn ) {
	return document.data.rows.map( ( row ) => ( {
		date: parseCalendarDate( row[ dateColumn.id ] ),
		value: toFiniteNumber( row[ valueColumn.id ] ),
	} ) );
}

export function validateHeatmapRecipe( document ) {
	const errors = [];
	const xColumn = getColumn( document, document?.encoding?.x );
	const valueColumn = getColumn( document, document?.encoding?.color );
	const isCalendar = document?.recipe?.options?.mode === 'calendar';
	const yColumn = isCalendar
		? null
		: getColumn( document, document?.encoding?.y );

	if ( ! xColumn ) {
		errors.push( HEATMAP_RECIPE_ERROR_CODES.MISSING_X_COLUMN );
	}
	if ( ! isCalendar && ( ! yColumn || yColumn.id === xColumn?.id ) ) {
		errors.push( HEATMAP_RECIPE_ERROR_CODES.MISSING_Y_COLUMN );
	}
	if ( ! valueColumn || valueColumn.type !== 'number' ) {
		errors.push( HEATMAP_RECIPE_ERROR_CODES.MISSING_VALUE_COLUMN );
	}
	if ( ! xColumn || ( ! isCalendar && ! yColumn ) || ! valueColumn ) {
		return errors;
	}

	if ( isCalendar ) {
		const rows = getCalendarRows( document, xColumn, valueColumn );
		if (
			! rows.length ||
			rows.some( ( row ) => ! row.date || row.value === null )
		) {
			errors.push( HEATMAP_RECIPE_ERROR_CODES.INVALID_VALUES );
		}

		const dates = rows
			.filter( ( row ) => row.date )
			.map( ( row ) => row.date.toISOString().slice( 0, 10 ) );
		if ( new Set( dates ).size !== dates.length ) {
			errors.push( HEATMAP_RECIPE_ERROR_CODES.DUPLICATE_CELL );
		}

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

function compileCalendarHeatmapRecipe( {
	Plot,
	document,
	width,
	fallbackAriaLabel,
} ) {
	const dateColumn = getColumn( document, document.encoding.x );
	const valueColumn = getColumn( document, document.encoding.color );
	const weekdayLabels = [
		__( 'Monday', 'chartquill' ),
		__( 'Tuesday', 'chartquill' ),
		__( 'Wednesday', 'chartquill' ),
		__( 'Thursday', 'chartquill' ),
		__( 'Friday', 'chartquill' ),
		__( 'Saturday', 'chartquill' ),
		__( 'Sunday', 'chartquill' ),
	];
	const dateFormatter = new Intl.DateTimeFormat( undefined, {
		dateStyle: document.formatting.dateStyle,
		timeZone: 'UTC',
	} );
	const monthFormatter = new Intl.DateTimeFormat( undefined, {
		month: 'short',
		timeZone: 'UTC',
	} );
	const convertedRows = getCalendarRows(
		document,
		dateColumn,
		valueColumn
	).sort( ( first, second ) => first.date - second.date );
	const firstDate = convertedRows[ 0 ].date;
	const firstWeekday = ( firstDate.getUTCDay() + 6 ) % 7;
	const firstWeekStart = new Date(
		Date.UTC(
			firstDate.getUTCFullYear(),
			firstDate.getUTCMonth(),
			firstDate.getUTCDate() - firstWeekday
		)
	);
	const data = convertedRows.map( ( row ) => {
		const day = ( row.date.getUTCDay() + 6 ) % 7;
		const week = Math.floor(
			( row.date.getTime() - firstWeekStart.getTime() ) / 604800000
		);

		return {
			...row,
			day: weekdayLabels[ day ],
			formattedDate: dateFormatter.format( row.date ),
			formattedValue: formatValue(
				row.value,
				document.content.unit,
				document.formatting
			),
			week,
		};
	} );
	const monthLabels = new Map();
	let previousMonth = -1;

	data.forEach( ( row ) => {
		const month = row.date.getUTCMonth();
		if ( month !== previousMonth ) {
			monthLabels.set( row.week, monthFormatter.format( row.date ) );
			previousMonth = month;
		}
	} );
	const getTooltip = ( row ) =>
		sprintf(
			/* translators: 1: date, 2: formatted value. */
			__( '%1$s: %2$s', 'chartquill' ),
			row.formattedDate,
			row.formattedValue
		);
	const marks = [
		Plot.cell( data, {
			x: 'week',
			y: 'day',
			fill: 'value',
			inset: 1.25,
			tip: true,
			title: getTooltip,
		} ),
	];

	if ( document.transforms.heatmap.showCellValues && width >= 720 ) {
		marks.push(
			Plot.text( data, {
				x: 'week',
				y: 'day',
				text: 'formattedValue',
				...cellLabelStyle,
				fontSize: 8,
			} )
		);
	}

	return {
		width,
		height: getChartHeight( document.presentation, 300 ),
		marginTop: 36,
		marginLeft: 86,
		x: {
			axis: 'top',
			label: dateColumn.label,
			ticks: Array.from( monthLabels.keys() ),
			tickFormat: ( week ) => monthLabels.get( week ) || '',
		},
		y: {
			label: null,
			domain: weekdayLabels,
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

export function compileHeatmapRecipe( {
	Plot,
	document,
	width = 640,
	fallbackAriaLabel = __( 'Chart', 'chartquill' ),
} ) {
	if ( validateHeatmapRecipe( document ).length ) {
		return null;
	}

	if ( document?.recipe?.options?.mode === 'calendar' ) {
		return compileCalendarHeatmapRecipe( {
			Plot,
			document,
			width,
			fallbackAriaLabel,
		} );
	}

	if ( document?.recipe?.options?.mode !== 'heatmap' ) {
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
				...cellLabelStyle,
				fontSize: 11,
			} )
		);
	}

	return {
		width,
		height: getChartHeight( document.presentation, 360 ),
		marginLeft: 72,
		x: {
			domain: [ ...new Set( data.map( ( row ) => row.x ) ) ],
			label: xColumn.label,
			ticks: getTickCount( document.scales.x.tickDensity ),
		},
		y: {
			domain: [ ...new Set( data.map( ( row ) => row.y ) ) ],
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
	supports: ( recipe ) =>
		[ 'heatmap', 'calendar' ].includes( recipe.options.mode ) ||
		hasRecipeModeExtension(
			'heatmap',
			recipe.version || 1,
			recipe.options.mode
		),
	compile: ( context ) =>
		[ 'heatmap', 'calendar' ].includes(
			context.document.recipe.options.mode
		)
			? compileHeatmapRecipe( context )
			: getRecipeModeExtension(
					'heatmap',
					context.document.recipe.version,
					context.document.recipe.options.mode
			  )?.compile( context ) || null,
	validate: ( document ) =>
		[ 'heatmap', 'calendar' ].includes( document.recipe.options.mode )
			? validateHeatmapRecipe( document )
			: getRecipeModeExtension(
					'heatmap',
					document.recipe.version,
					document.recipe.options.mode
			  )?.validate?.( document ) || [],
} );
