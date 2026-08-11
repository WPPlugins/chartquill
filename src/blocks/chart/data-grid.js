import { csvParseRows, tsvFormatRows, tsvParseRows } from 'd3-dsv';

function cloneDataGrid( rows ) {
	return rows.map( ( row ) => [ ...row ] );
}

function normalizeDataGrid( rows, minimumRows = 2, minimumColumns = 2 ) {
	const width = Math.max(
		minimumColumns,
		...rows.map( ( row ) => row.length )
	);
	const normalized = rows.map( ( row ) =>
		Array.from( { length: width }, ( unused, index ) =>
			String( row[ index ] ?? '' )
		)
	);

	while ( normalized.length < minimumRows ) {
		normalized.push( Array( width ).fill( '' ) );
	}

	return normalized;
}

export function parseTabularText( text ) {
	const value = String( text ?? '' );

	if ( ! value.trim() ) {
		return [];
	}

	const firstLine = value.split( /\r?\n/, 1 )[ 0 ];
	return firstLine.includes( '\t' )
		? tsvParseRows( value )
		: csvParseRows( value );
}

/**
 * Convert CSV or spreadsheet text into the controlled editor value.
 *
 * @param {string} text Serialized chart data.
 * @return {string[][]} Rectangular grid with the minimum chart shape.
 */
export function parseDataGrid( text ) {
	return normalizeDataGrid( parseTabularText( text ) );
}

/**
 * Convert the controlled editor value into the canonical tab-separated draft.
 *
 * @param {string[][]} rows Editor rows, including the heading row.
 * @return {string} Canonical draft text.
 */
export function serializeDataGrid( rows ) {
	return tsvFormatRows(
		rows.map( ( row ) => row.map( ( cell ) => String( cell ?? '' ) ) )
	);
}

export function updateDataGridCell( rows, rowIndex, columnIndex, value ) {
	return rows.map( ( row, currentRow ) =>
		currentRow === rowIndex
			? row.map( ( cell, currentColumn ) =>
					currentColumn === columnIndex ? value : cell
			  )
			: [ ...row ]
	);
}

export function insertDataGridRow( rows, rowIndex ) {
	const nextRows = cloneDataGrid( rows );
	const position = Math.max( 1, Math.min( rowIndex, nextRows.length ) );
	nextRows.splice( position, 0, Array( nextRows[ 0 ].length ).fill( '' ) );
	return nextRows;
}

export function addDataGridRow( rows ) {
	return insertDataGridRow( rows, rows.length );
}

export function removeDataGridRow( rows, rowIndex ) {
	if ( rows.length <= 2 || rowIndex === 0 ) {
		return cloneDataGrid( rows );
	}

	return rows
		.filter( ( unused, index ) => index !== rowIndex )
		.map( ( row ) => [ ...row ] );
}

export function insertDataGridColumn( rows, columnIndex ) {
	const position = Math.max(
		0,
		Math.min( columnIndex, rows[ 0 ]?.length || 0 )
	);

	return rows.map( ( row ) => {
		const nextRow = [ ...row ];
		nextRow.splice( position, 0, '' );
		return nextRow;
	} );
}

export function addDataGridColumn( rows ) {
	return insertDataGridColumn( rows, rows[ 0 ]?.length || 0 );
}

export function removeDataGridColumn( rows, columnIndex ) {
	if ( rows[ 0 ].length <= 2 ) {
		return cloneDataGrid( rows );
	}

	return rows.map( ( row ) =>
		row.filter( ( unused, index ) => index !== columnIndex )
	);
}

export function isTabularClipboardText( text ) {
	return /[\t\r\n]/.test( String( text ?? '' ) );
}

/**
 * Paste a rectangular spreadsheet/CSV selection at a controlled grid position.
 * Existing cells outside the pasted range are preserved and the grid expands
 * when required.
 *
 * @param {string[][]} rows        Current editor value.
 * @param {number}     startRow    Zero-based destination row.
 * @param {number}     startColumn Zero-based destination column.
 * @param {string}     text        Clipboard text.
 * @return {string[][]} Updated rectangular editor value.
 */
export function pasteDataGrid( rows, startRow, startColumn, text ) {
	const pastedRows = parseTabularText( text );

	if ( pastedRows.length === 0 ) {
		return cloneDataGrid( rows );
	}

	const targetRow = Math.max( 0, startRow );
	const targetColumn = Math.max( 0, startColumn );
	const pastedWidth = Math.max( ...pastedRows.map( ( row ) => row.length ) );
	const height = Math.max( rows.length, targetRow + pastedRows.length );
	const width = Math.max(
		rows[ 0 ]?.length || 0,
		targetColumn + pastedWidth
	);
	const nextRows = normalizeDataGrid( rows, height, width );

	pastedRows.forEach( ( row, rowOffset ) => {
		row.forEach( ( cell, columnOffset ) => {
			nextRows[ targetRow + rowOffset ][ targetColumn + columnOffset ] =
				String( cell ?? '' );
		} );
	} );

	return nextRows;
}
