import { csvParseRows, tsvFormatRows, tsvParseRows } from 'd3-dsv';

import {
	CHART_DOCUMENT_ERROR_CODES,
	ChartDocumentError,
	createChartDocumentFromRows,
	normalizeChartDocument,
	validateChartDocument,
} from './chart-document';

export function createChartDocumentFromDelimitedText( text, baseDocument ) {
	const value = String( text ?? '' ).trim();

	if ( ! value ) {
		throw new ChartDocumentError( CHART_DOCUMENT_ERROR_CODES.EMPTY_INPUT );
	}

	const firstLine = value.split( /\r?\n/, 1 )[ 0 ];
	const parsedRows = firstLine.includes( '\t' )
		? tsvParseRows( value )
		: csvParseRows( value );

	return createChartDocumentFromRows( parsedRows, baseDocument );
}

export function prepareChartDocumentFromDelimitedText( text, baseDocument ) {
	const document = createChartDocumentFromDelimitedText( text, baseDocument );
	const validation = validateChartDocument( document );

	return {
		document,
		errors: validation.errors,
		valid: validation.valid,
	};
}

export function chartDocumentToDelimitedText( value ) {
	const document = normalizeChartDocument( value );
	const header = document.data.columns.map( ( column ) => column.label );
	const rows = document.data.rows.map( ( row ) =>
		document.data.columns.map( ( column ) => row[ column.id ] ?? '' )
	);

	return tsvFormatRows( [ header, ...rows ] );
}
