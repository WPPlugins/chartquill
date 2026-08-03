import { __, sprintf } from '@wordpress/i18n';

import { resolveSeriesPalette } from '../presentation-extensions';

export const DEFAULT_SERIES_PALETTE = Object.freeze( [
	'#0b57a4',
	'#b43c16',
	'#00876c',
	'#8b4a9c',
	'#9a6700',
	'#0b7c9d',
	'#b12f6b',
	'#4d5156',
] );

export function getSeriesPalette( document, seriesDomain = [] ) {
	return resolveSeriesPalette(
		document,
		seriesDomain,
		DEFAULT_SERIES_PALETTE
	);
}

export function getColumn( document, id ) {
	return document?.data?.columns?.find( ( column ) => column.id === id );
}

export function toFiniteNumber( value ) {
	if ( typeof value === 'number' ) {
		return Number.isFinite( value ) ? value : null;
	}

	const stringValue = String( value ?? '' ).trim();

	if ( ! stringValue ) {
		return null;
	}

	const number = Number( stringValue.replace( /,/g, '' ) );
	return Number.isFinite( number ) ? number : null;
}

export function convertValue( value, type ) {
	if ( type === 'number' ) {
		return toFiniteNumber( value );
	}

	if ( type === 'date' ) {
		const stringValue = String( value ?? '' ).trim();

		if ( ! stringValue ) {
			return null;
		}

		const date = new Date( stringValue );
		return Number.isNaN( date.getTime() ) ? null : date;
	}

	const stringValue = String( value ?? '' ).trim();
	return stringValue || null;
}

export function createNumberFormatter( formatting = {} ) {
	const options = {};
	const decimals = formatting.decimalPlaces;

	if ( Number.isInteger( decimals ) ) {
		options.minimumFractionDigits = decimals;
		options.maximumFractionDigits = decimals;
	}

	if ( formatting.valueStyle === 'compact' ) {
		options.notation = 'compact';
		options.compactDisplay = 'short';
	} else if ( formatting.valueStyle === 'currency' ) {
		options.style = 'currency';
		options.currency = formatting.currency || 'USD';
	} else if ( formatting.valueStyle === 'percent' ) {
		options.style = 'percent';
	}

	return new Intl.NumberFormat( undefined, options );
}

export function formatValue( value, unit = '', formatting = {} ) {
	const formatted = createNumberFormatter( formatting ).format( value );
	const hasIntrinsicUnit = [ 'currency', 'percent' ].includes(
		formatting.valueStyle
	);

	return unit && ! hasIntrinsicUnit
		? sprintf(
				/* translators: 1: formatted numeric value, 2: unit label. */
				__( '%1$s %2$s', 'chartquill' ),
				formatted,
				unit
		  )
		: formatted;
}

export function formatPercentage( ratio ) {
	return new Intl.NumberFormat( undefined, {
		style: 'percent',
		maximumFractionDigits: 1,
	} ).format( ratio );
}

export function formatDimensionValue( value, formatting = {} ) {
	if ( value instanceof Date ) {
		const dateStyle = [ 'short', 'medium', 'long' ].includes(
			formatting.dateStyle
		)
			? formatting.dateStyle
			: 'medium';
		return new Intl.DateTimeFormat( undefined, { dateStyle } ).format(
			value
		);
	}

	return String( value );
}

export function getValueAxisLabel( column, unit = '' ) {
	return unit
		? sprintf(
				/* translators: 1: value column label, 2: unit label. */
				__( '%1$s (%2$s)', 'chartquill' ),
				column.label,
				unit
		  )
		: column.label;
}

export function getAccentColor( document ) {
	return document?.appearance?.color || 'currentColor';
}

export function uniqueInOrder( values ) {
	return Array.from( new Set( values ) );
}

export function getSeriesDomain( rows, key = 'series' ) {
	return uniqueInOrder(
		rows
			.map( ( row ) => String( row[ key ] ?? '' ).trim() )
			.filter( Boolean )
	);
}

export function getSeriesColorScale(
	seriesDomain,
	seriesColumn,
	palette = DEFAULT_SERIES_PALETTE
) {
	return {
		type: 'ordinal',
		domain: seriesDomain,
		range: seriesDomain.map(
			( label, index ) => palette[ index % palette.length ]
		),
		label: seriesColumn?.label || __( 'Series', 'chartquill' ),
	};
}

export function getSeriesLegend(
	seriesDomain,
	seriesColumn,
	palette = DEFAULT_SERIES_PALETTE
) {
	return {
		label: seriesColumn?.label || __( 'Series', 'chartquill' ),
		items: seriesDomain.map( ( label, index ) => ( {
			label,
			color: palette[ index % palette.length ],
		} ) ),
	};
}

export function getChartAriaOptions(
	document,
	fallbackAriaLabel = __( 'Chart', 'chartquill' )
) {
	return {
		ariaLabel: document?.content?.title || fallbackAriaLabel,
		ariaDescription: document?.content?.summary || undefined,
	};
}

export function getChartStyle() {
	return {
		background: 'transparent',
		color: 'currentColor',
		fontFamily: 'inherit',
		fontSize: 12,
	};
}

export function sortRowsByCategory(
	rows,
	document,
	categoryKey = 'category',
	valueKey = 'value'
) {
	const order = document?.transforms?.categoryOrder || 'original';
	if ( order === 'original' ) {
		return rows;
	}

	const totals = new Map();
	rows.forEach( ( row ) => {
		const key = String( row[ categoryKey ] ?? '' );
		totals.set(
			key,
			( totals.get( key ) || 0 ) + ( Number( row[ valueKey ] ) || 0 )
		);
	} );
	const categories = Array.from( totals.keys() );
	categories.sort( ( first, second ) => {
		if ( order === 'alphabetical' ) {
			return first.localeCompare( second );
		}
		const difference =
			( totals.get( first ) || 0 ) - ( totals.get( second ) || 0 );
		return order === 'value-descending' ? -difference : difference;
	} );
	const ranks = new Map(
		categories.map( ( category, index ) => [ category, index ] )
	);

	return rows
		.map( ( row, index ) => ( { row, index } ) )
		.sort(
			( first, second ) =>
				( ranks.get( String( first.row[ categoryKey ] ?? '' ) ) || 0 ) -
					( ranks.get( String( second.row[ categoryKey ] ?? '' ) ) ||
						0 ) || first.index - second.index
		)
		.map( ( item ) => item.row );
}
