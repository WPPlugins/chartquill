import { getChartRecipe, isChartRecipeAvailable } from './recipe-registry';
import { getRecipeModeExtension } from './recipe-mode-extensions';
import {
	normalizeFormattingSchema,
	normalizePresentationSchema,
	normalizeScaleSchema,
	normalizeTransformSchema,
} from './option-schemas';

export const CHART_DOCUMENT_SCHEMA_VERSION = 2;

const LEGACY_CHART_DOCUMENT_SCHEMA_VERSION = 1;
const SUPPORTED_SCHEMA_VERSIONS = new Set( [
	LEGACY_CHART_DOCUMENT_SCHEMA_VERSION,
	CHART_DOCUMENT_SCHEMA_VERSION,
] );

export const CHART_DOCUMENT_ERROR_CODES = Object.freeze( {
	EMPTY_INPUT: 'empty-input',
	EMPTY_ROWS: 'empty-rows',
	INVALID_SHAPE: 'invalid-shape',
	MISSING_NUMERIC_COLUMN: 'missing-numeric-column',
	MISSING_NUMERIC_VALUES: 'missing-numeric-values',
	MISSING_X_NUMERIC_COLUMN: 'missing-x-numeric-column',
	MISSING_X_NUMERIC_VALUES: 'missing-x-numeric-values',
	MISSING_CATEGORY_VALUES: 'missing-category-values',
	MISSING_SERIES_COLUMN: 'missing-series-column',
	MISSING_SERIES_VALUES: 'missing-series-values',
	DUPLICATE_SERIES_CATEGORY: 'duplicate-series-category',
	DUPLICATE_CATEGORY: 'duplicate-category',
	DUPLICATE_X_SERIES: 'duplicate-x-series',
	NEGATIVE_VALUES: 'negative-values',
	NO_POSITIVE_VALUES: 'no-positive-values',
	TOO_MANY_CATEGORIES: 'too-many-categories',
	TOO_MANY_SERIES: 'too-many-series',
	UNSUPPORTED_SERIES: 'unsupported-series',
	UNSUPPORTED_RECIPE: 'unsupported-recipe',
	UNSUPPORTED_SCHEMA: 'unsupported-schema',
} );

export class ChartDocumentError extends Error {
	constructor( code ) {
		super( code );
		this.name = 'ChartDocumentError';
		this.code = code;
	}
}

const COLUMN_TYPES = new Set( [ 'string', 'number', 'date' ] );

const DEFAULT_RECIPE = {
	id: 'bar',
	version: 1,
	options: {
		orientation: 'vertical',
		mode: 'single',
	},
};

const RECIPE_OPTION_DEFAULTS = Object.freeze( {
	bar: DEFAULT_RECIPE.options,
	heatmap: {
		mode: 'heatmap',
	},
	histogram: {
		mode: 'histogram',
	},
	line: {
		mode: 'line',
		xScale: 'auto',
		showPoints: true,
	},
	scatter: {
		mode: 'points',
	},
	pie: {
		mode: 'pie',
	},
} );

const DEFAULT_CHART_DOCUMENT = {
	schemaVersion: CHART_DOCUMENT_SCHEMA_VERSION,
	recipe: DEFAULT_RECIPE,
	data: {
		columns: [
			{ id: 'category', label: 'Category', type: 'string' },
			{ id: 'value', label: 'Value', type: 'number' },
		],
		rows: [
			{ category: 'Research', value: 42 },
			{ category: 'Design', value: 68 },
			{ category: 'Development', value: 91 },
		],
	},
	encoding: {
		x: 'category',
		y: 'value',
		series: null,
		color: null,
		size: null,
	},
	content: {
		title: 'Project activity',
		summary: 'Development has the highest activity in this sample dataset.',
		source: 'Sample data',
		unit: '',
		isSample: true,
	},
	formatting: normalizeFormattingSchema(),
	scales: normalizeScaleSchema(),
	transforms: normalizeTransformSchema(),
	presentation: normalizePresentationSchema(),
	appearance: {
		colorMode: 'single',
		color: null,
		palette: 'chartquill-default',
		overrides: [],
		markOverrides: [],
		conditionalRules: [],
	},
	annotations: {
		schemaVersion: 1,
		referenceLines: [],
		callouts: [],
		ranges: [],
		directLabels: false,
	},
};

function clone( value ) {
	return JSON.parse( JSON.stringify( value ) );
}

function isObject( value ) {
	return Boolean(
		value && typeof value === 'object' && ! Array.isArray( value )
	);
}

function toStringValue( value, fallback = '' ) {
	return typeof value === 'string' ? value : fallback;
}

function normalizeHexColor( value ) {
	if ( typeof value !== 'string' ) {
		return null;
	}

	const color = value.trim().toLowerCase();

	return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test( color ) ? color : null;
}

const COLOR_RULE_OPERATORS = new Set( [
	'greater-than',
	'greater-than-or-equal',
	'less-than',
	'less-than-or-equal',
	'between',
	'positive',
	'negative',
] );

function normalizeKeyedColors( value, limit ) {
	return Array.isArray( value )
		? value
				.filter( ( item ) => isObject( item ) )
				.map( ( item ) => ( {
					key: toStringValue( item.key ).trim().slice( 0, 240 ),
					color: normalizeHexColor( item.color ),
				} ) )
				.filter( ( item ) => item.key && item.color )
				.slice( 0, limit )
		: [];
}

function normalizeConditionalRules( value ) {
	return Array.isArray( value )
		? value
				.filter( ( rule ) => isObject( rule ) )
				.map( ( rule ) => {
					const operator = COLOR_RULE_OPERATORS.has( rule.operator )
						? rule.operator
						: 'greater-than';
					const threshold = Number( rule.value );
					const maximum = Number( rule.maximum );
					const start = Number.isFinite( threshold ) ? threshold : 0;
					const end = Number.isFinite( maximum ) ? maximum : start;

					return {
						operator,
						value: Math.min( start, end ),
						maximum: Math.max( start, end ),
						color: normalizeHexColor( rule.color ),
					};
				} )
				.filter( ( rule ) => rule.color )
				.slice( 0, 4 )
		: [];
}

function normalizeCoordinate( value ) {
	if ( typeof value === 'number' && Number.isFinite( value ) ) {
		return value;
	}

	if ( typeof value !== 'string' ) {
		return null;
	}

	const candidate = value.trim().slice( 0, 120 );
	if ( ! candidate ) {
		return null;
	}

	const number = Number( candidate );
	return Number.isFinite( number ) ? number : candidate;
}

function normalizeCallouts( value ) {
	return Array.isArray( value )
		? value
				.filter( ( callout ) => isObject( callout ) )
				.map( ( callout ) => ( {
					pointKey: toStringValue( callout.pointKey )
						.trim()
						.slice( 0, 240 ),
					x: normalizeCoordinate( callout.x ),
					y: Number( callout.y ),
					label: toStringValue( callout.label )
						.trim()
						.slice( 0, 120 ),
					color: normalizeHexColor( callout.color ) || '#8b0000',
				} ) )
				.filter(
					( callout ) =>
						callout.x !== null &&
						Number.isFinite( callout.y ) &&
						callout.label
				)
				.slice( 0, 6 )
		: [];
}

function normalizeRanges( value ) {
	return Array.isArray( value )
		? value
				.filter( ( range ) => isObject( range ) )
				.map( ( range ) => ( {
					axis: range.axis === 'x' ? 'x' : 'y',
					start: normalizeCoordinate( range.start ),
					end: normalizeCoordinate( range.end ),
					label: toStringValue( range.label ).trim().slice( 0, 120 ),
					color: normalizeHexColor( range.color ) || '#0b57a4',
				} ) )
				.filter(
					( range ) => range.start !== null && range.end !== null
				)
				.slice( 0, 4 )
		: [];
}

function getSchemaVersion( value ) {
	return isObject( value ) && Number.isInteger( value.schemaVersion )
		? value.schemaVersion
		: LEGACY_CHART_DOCUMENT_SCHEMA_VERSION;
}

export function isSupportedChartDocument( value ) {
	return SUPPORTED_SCHEMA_VERSIONS.has( getSchemaVersion( value ) );
}

function normalizeRecipe( input, sourceSchemaVersion ) {
	if ( sourceSchemaVersion === LEGACY_CHART_DOCUMENT_SCHEMA_VERSION ) {
		const legacyRecipe = toStringValue(
			input.recipe,
			'vertical-bar'
		).trim();

		if ( ! legacyRecipe || legacyRecipe === 'vertical-bar' ) {
			return clone( DEFAULT_RECIPE );
		}

		return {
			id: legacyRecipe,
			version: 1,
			options: {},
		};
	}

	const candidate = isObject( input.recipe ) ? input.recipe : {};
	const stringRecipe = toStringValue( input.recipe ).trim();
	const id = toStringValue( candidate.id, stringRecipe ).trim() || 'bar';
	const version =
		Number.isInteger( candidate.version ) && candidate.version > 0
			? candidate.version
			: 1;
	const options = isObject( candidate.options )
		? clone( candidate.options )
		: {};

	const defaults = RECIPE_OPTION_DEFAULTS[ id ] || {};
	const normalizedOptions = {
		...defaults,
		...options,
	};

	Object.entries( defaults ).forEach( ( [ key, fallback ] ) => {
		if ( typeof fallback === 'string' ) {
			const candidateValue = normalizedOptions[ key ];

			normalizedOptions[ key ] =
				typeof candidateValue === 'string' && candidateValue.trim()
					? candidateValue.trim()
					: fallback;
		} else if ( typeof fallback === 'boolean' ) {
			normalizedOptions[ key ] =
				typeof normalizedOptions[ key ] === 'boolean'
					? normalizedOptions[ key ]
					: fallback;
		}
	} );

	return {
		id,
		version,
		options: normalizedOptions,
	};
}

function toColumnId( label, index, usedIds ) {
	const base =
		String( label || '' )
			.toLowerCase()
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' ) || 'column-' + ( index + 1 );
	let id = base;
	let suffix = 2;

	while ( usedIds.has( id ) ) {
		id = base + '-' + suffix;
		suffix += 1;
	}

	usedIds.add( id );
	return id;
}

function inferColumnType( values ) {
	const populatedValues = values.filter(
		( value ) => String( value ?? '' ).trim() !== ''
	);

	if (
		populatedValues.length &&
		populatedValues.every( ( value ) => {
			const number = Number( String( value ).replace( /,/g, '' ) );
			return Number.isFinite( number );
		} )
	) {
		return 'number';
	}

	return 'string';
}

function coerceValue( value, type ) {
	if ( type === 'number' ) {
		if ( typeof value === 'number' ) {
			return Number.isFinite( value ) ? value : null;
		}

		const number = Number( String( value ?? '' ).replace( /,/g, '' ) );
		return String( value ?? '' ).trim() && Number.isFinite( number )
			? number
			: null;
	}

	if ( type === 'date' ) {
		const stringValue = String( value ?? '' ).trim();
		return stringValue && ! Number.isNaN( Date.parse( stringValue ) )
			? stringValue
			: '';
	}

	return String( value ?? '' );
}

function normalizeColumns( columns ) {
	if ( ! Array.isArray( columns ) || columns.length < 2 ) {
		return DEFAULT_CHART_DOCUMENT.data.columns.map( ( column ) => ( {
			column: clone( column ),
			sourceId: column.id,
		} ) );
	}

	const usedIds = new Set();

	return columns.map( ( column, index ) => {
		const candidate = isObject( column ) ? column : {};
		const label =
			toStringValue( candidate.label ).trim() ||
			'Column ' + ( index + 1 );
		const sourceId = toStringValue( candidate.id ).trim() || label;

		return {
			column: {
				id: toColumnId( sourceId, index, usedIds ),
				label,
				type: COLUMN_TYPES.has( candidate.type )
					? candidate.type
					: 'string',
			},
			sourceId,
		};
	} );
}

function readSourceValue( source, descriptor ) {
	if (
		Object.prototype.hasOwnProperty.call( source, descriptor.column.id )
	) {
		return source[ descriptor.column.id ];
	}

	return Object.prototype.hasOwnProperty.call( source, descriptor.sourceId )
		? source[ descriptor.sourceId ]
		: '';
}

function resolveEncodingId( requestedId, descriptors ) {
	const descriptor = descriptors.find(
		( item ) =>
			item.column.id === requestedId || item.sourceId === requestedId
	);

	return descriptor?.column.id;
}

export function createDefaultChartDocument() {
	return clone( DEFAULT_CHART_DOCUMENT );
}

export function normalizeChartDocument( value ) {
	const input = isObject( value ) ? value : {};
	const sourceSchemaVersion = getSchemaVersion( input );
	const schemaVersion = SUPPORTED_SCHEMA_VERSIONS.has( sourceSchemaVersion )
		? CHART_DOCUMENT_SCHEMA_VERSION
		: sourceSchemaVersion;
	const recipe = normalizeRecipe( input, sourceSchemaVersion );
	const data = isObject( input.data ) ? input.data : {};
	const columnDescriptors = normalizeColumns( data.columns );
	const columns = columnDescriptors.map( ( item ) => item.column );
	const rows = Array.isArray( data.rows )
		? data.rows.map( ( row ) => {
				const source = isObject( row ) ? row : {};
				return Object.fromEntries(
					columnDescriptors.map( ( descriptor ) => [
						descriptor.column.id,
						coerceValue(
							readSourceValue( source, descriptor ),
							descriptor.column.type
						),
					] )
				);
		  } )
		: [];
	const encoding = isObject( input.encoding ) ? input.encoding : {};
	const numericColumn = columns.find(
		( column ) => column.type === 'number'
	);
	const requestedX = resolveEncodingId( encoding.x, columnDescriptors );
	const requestedY = resolveEncodingId( encoding.y, columnDescriptors );
	const requestedSeries = resolveEncodingId(
		encoding.series,
		columnDescriptors
	);
	const requestedColor = resolveEncodingId(
		encoding.color,
		columnDescriptors
	);
	const requestedSize = resolveEncodingId( encoding.size, columnDescriptors );
	const isHeatmap = recipe.id === 'heatmap';
	const x = requestedX || columns[ 0 ].id;
	const y =
		columns.find( ( column ) =>
			isHeatmap
				? column.id === requestedY
				: column.id === requestedY && column.type === 'number'
		)?.id ||
		( isHeatmap ? columns[ 1 ]?.id : null ) ||
		numericColumn?.id ||
		columns[ 1 ].id;
	const series =
		requestedSeries && requestedSeries !== x && requestedSeries !== y
			? requestedSeries
			: null;
	const color =
		columns.find(
			( column ) =>
				column.id === requestedColor && column.type === 'number'
		)?.id ||
		( isHeatmap ? numericColumn?.id || null : requestedColor || null );
	const size =
		columns.find(
			( column ) =>
				column.id === requestedSize && column.type === 'number'
		)?.id || null;
	const content = isObject( input.content ) ? input.content : {};
	const appearance = isObject( input.appearance )
		? clone( input.appearance )
		: {};
	const annotations = isObject( input.annotations )
		? clone( input.annotations )
		: {};
	const colorMode =
		toStringValue( appearance.colorMode, 'single' ).trim() || 'single';
	const palette =
		toStringValue( appearance.palette, 'chartquill-default' ).trim() ||
		'chartquill-default';

	return {
		schemaVersion,
		recipe,
		data: {
			columns,
			rows,
		},
		encoding: {
			...encoding,
			x,
			y,
			series,
			color,
			size,
		},
		content: {
			...content,
			title: toStringValue( content.title ),
			summary: toStringValue( content.summary ),
			source: toStringValue( content.source ),
			unit: toStringValue( content.unit ),
			isSample:
				typeof content.isSample === 'boolean'
					? content.isSample
					: false,
		},
		formatting: normalizeFormattingSchema( input.formatting ),
		scales: normalizeScaleSchema( input.scales ),
		transforms: normalizeTransformSchema( input.transforms ),
		presentation: normalizePresentationSchema( input.presentation ),
		appearance: {
			...appearance,
			colorMode,
			color: normalizeHexColor( appearance.color ),
			palette,
			overrides: normalizeKeyedColors( appearance.overrides, 16 ),
			markOverrides: normalizeKeyedColors( appearance.markOverrides, 32 ),
			conditionalRules: normalizeConditionalRules(
				appearance.conditionalRules
			),
		},
		annotations: {
			...annotations,
			schemaVersion: 1,
			referenceLines: Array.isArray( annotations.referenceLines )
				? annotations.referenceLines
						.filter( ( line ) => isObject( line ) )
						.map( ( line ) => ( {
							axis: line.axis === 'x' ? 'x' : 'y',
							value:
								typeof line.value === 'number'
									? line.value
									: Number( line.value ),
							label: toStringValue( line.label ).slice( 0, 120 ),
							color: normalizeHexColor( line.color ) || '#8b0000',
						} ) )
						.filter( ( line ) => Number.isFinite( line.value ) )
						.slice( 0, 4 )
				: [],
			callouts: normalizeCallouts( annotations.callouts ),
			ranges: normalizeRanges( annotations.ranges ),
			directLabels: Boolean( annotations.directLabels ),
		},
	};
}

export function validateChartDocument( value ) {
	const document = normalizeChartDocument( value );
	const errors = [];

	if ( document.schemaVersion !== CHART_DOCUMENT_SCHEMA_VERSION ) {
		errors.push( CHART_DOCUMENT_ERROR_CODES.UNSUPPORTED_SCHEMA );
	}

	if ( ! isChartRecipeAvailable( document.recipe ) ) {
		errors.push( CHART_DOCUMENT_ERROR_CODES.UNSUPPORTED_RECIPE );
	}

	const registeredRecipe = getChartRecipe(
		document.recipe.id,
		document.recipe.version
	);

	if ( typeof registeredRecipe?.validate === 'function' ) {
		errors.push( ...registeredRecipe.validate( document ) );
	}

	if ( document.data.columns.length < 2 ) {
		errors.push( CHART_DOCUMENT_ERROR_CODES.INVALID_SHAPE );
	}

	if ( ! document.data.rows.length ) {
		errors.push( CHART_DOCUMENT_ERROR_CODES.EMPTY_ROWS );
	}

	const quantitativeEncoding =
		document.recipe.id === 'heatmap'
			? document.encoding.color
			: document.encoding.y;
	const quantitativeColumn = document.data.columns.find(
		( column ) => column.id === quantitativeEncoding
	);

	if ( ! quantitativeColumn || quantitativeColumn.type !== 'number' ) {
		errors.push( CHART_DOCUMENT_ERROR_CODES.MISSING_NUMERIC_COLUMN );
	} else if (
		! document.data.rows.some( ( row ) =>
			Number.isFinite( row[ quantitativeEncoding ] )
		)
	) {
		errors.push( CHART_DOCUMENT_ERROR_CODES.MISSING_NUMERIC_VALUES );
	}

	return {
		document,
		errors,
		valid: errors.length === 0,
	};
}

export function createChartDocumentFromRows(
	parsedRows,
	baseDocument = createDefaultChartDocument()
) {
	if (
		! Array.isArray( parsedRows ) ||
		parsedRows.length < 2 ||
		! Array.isArray( parsedRows[ 0 ] ) ||
		parsedRows[ 0 ].length < 2
	) {
		throw new ChartDocumentError(
			CHART_DOCUMENT_ERROR_CODES.INVALID_SHAPE
		);
	}

	const width = parsedRows[ 0 ].length;
	const candidateRows = parsedRows.slice( 1 );

	if ( candidateRows.some( ( row ) => ! Array.isArray( row ) ) ) {
		throw new ChartDocumentError(
			CHART_DOCUMENT_ERROR_CODES.INVALID_SHAPE
		);
	}

	const populatedRows = candidateRows.filter( ( row ) =>
		row.some( ( cell ) => String( cell ?? '' ).trim() !== '' )
	);

	if ( populatedRows.some( ( row ) => row.length !== width ) ) {
		throw new ChartDocumentError(
			CHART_DOCUMENT_ERROR_CODES.INVALID_SHAPE
		);
	}

	const usedIds = new Set();
	const columns = parsedRows[ 0 ].map( ( label, index ) => {
		const values = populatedRows.map( ( row ) => row[ index ] ?? '' );
		return {
			id: toColumnId( label, index, usedIds ),
			label: String( label ).trim() || 'Column ' + ( index + 1 ),
			type: inferColumnType( values ),
		};
	} );
	const rows = populatedRows.map( ( row ) =>
		Object.fromEntries(
			columns.map( ( column, index ) => [
				column.id,
				coerceValue( row[ index ], column.type ),
			] )
		)
	);
	const yColumn = columns.find( ( column ) => column.type === 'number' );
	const normalizedBaseDocument = normalizeChartDocument( baseDocument );

	if ( ! rows.length ) {
		throw new ChartDocumentError( CHART_DOCUMENT_ERROR_CODES.EMPTY_ROWS );
	}

	if ( ! yColumn ) {
		throw new ChartDocumentError(
			CHART_DOCUMENT_ERROR_CODES.MISSING_NUMERIC_COLUMN
		);
	}

	const preservedX = columns.find(
		( column ) => column.id === normalizedBaseDocument.encoding.x
	);
	const isHeatmap = normalizedBaseDocument.recipe.id === 'heatmap';
	const preservedY = columns.find(
		( column ) =>
			column.id === normalizedBaseDocument.encoding.y &&
			( isHeatmap || column.type === 'number' )
	);
	const usesQuantitativeX = [ 'scatter', 'histogram' ].includes(
		normalizedBaseDocument.recipe.id
	);
	const numericColumns = columns.filter(
		( column ) => column.type === 'number'
	);
	const x =
		preservedX?.id ||
		( usesQuantitativeX ? numericColumns[ 0 ]?.id : columns[ 0 ].id ) ||
		columns[ 0 ].id;
	let fallbackY = yColumn.id;

	if ( isHeatmap ) {
		fallbackY = columns.find(
			( column ) => column.id !== x && column.type !== 'number'
		)?.id;
	} else if ( normalizedBaseDocument.recipe.id === 'scatter' ) {
		fallbackY = numericColumns.find( ( column ) => column.id !== x )?.id;
	}

	const y =
		( preservedY?.id !== x ? preservedY?.id : null ) ||
		fallbackY ||
		yColumn.id;
	const preservedColor = numericColumns.find(
		( column ) => column.id === normalizedBaseDocument.encoding.color
	);
	const preservedSize = numericColumns.find(
		( column ) => column.id === normalizedBaseDocument.encoding.size
	);
	const color = isHeatmap
		? preservedColor?.id || numericColumns[ 0 ]?.id || null
		: preservedColor?.id || null;
	const size =
		preservedSize?.id ||
		( normalizedBaseDocument.recipe.options.mode === 'bubble'
			? numericColumns.find(
					( column ) => ! [ x, y ].includes( column.id )
			  )?.id || null
			: null );
	const preservedSeries = columns.find(
		( column ) =>
			column.id === normalizedBaseDocument.encoding.series &&
			column.id !== x &&
			column.id !== y
	);
	const isMultiSeriesBar =
		normalizedBaseDocument.recipe.id === 'bar' &&
		[
			'grouped',
			'stacked',
			'normalized',
			'diverging',
			'dumbbell',
		].includes( normalizedBaseDocument.recipe.options.mode );
	const extension = getRecipeModeExtension(
		normalizedBaseDocument.recipe.id,
		normalizedBaseDocument.recipe.version,
		normalizedBaseDocument.recipe.options.mode
	);
	const inferredSeries =
		isMultiSeriesBar || extension?.metadata?.seriesRequired
			? columns.find( ( column ) => column.id !== x && column.id !== y )
			: null;

	return normalizeChartDocument( {
		...normalizedBaseDocument,
		data: {
			columns,
			rows,
		},
		encoding: {
			x,
			y,
			series: preservedSeries?.id || inferredSeries?.id || null,
			color,
			size,
		},
	} );
}
