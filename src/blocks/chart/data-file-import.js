import { parseTabularText } from './data-grid';

export const MAX_DATA_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_DATA_FILE_ROWS = 5000;
export const MAX_DATA_FILE_COLUMNS = 100;
export const MAX_DATA_FILE_CELLS = 100000;

export const DATA_FILE_IMPORT_ERROR_CODES = Object.freeze( {
	EMPTY_FILE: 'empty-file',
	FILE_TOO_LARGE: 'file-too-large',
	INVALID_FILE: 'invalid-file',
	READ_FAILED: 'read-failed',
	TOO_MANY_CELLS: 'too-many-cells',
	TOO_MANY_COLUMNS: 'too-many-columns',
	TOO_MANY_ROWS: 'too-many-rows',
	UNSUPPORTED_FILE: 'unsupported-file',
} );

export class DataFileImportError extends Error {
	constructor( code ) {
		super( code );
		this.name = 'DataFileImportError';
		this.code = code;
	}
}

function hasSupportedExtension( fileName ) {
	return /\.(csv|tsv)$/i.test( String( fileName ?? '' ).trim() );
}

function countNonemptyDataRows( rows ) {
	return rows
		.slice( 1 )
		.filter( ( row ) =>
			row.some( ( cell ) => String( cell ?? '' ).trim() )
		).length;
}

/**
 * Read a local CSV/TSV file for the existing controlled data-grid workflow.
 *
 * The returned text is still only a draft. The editor's normal Apply action
 * performs ChartDocument parsing and validation before changing saved content.
 *
 * @param {File|Object} file Browser File-compatible object.
 * @return {Promise<{fileName: string, text: string, rowCount: number, columnCount: number}>} Import draft.
 */
export async function readDataFile( file ) {
	if ( ! file || typeof file.text !== 'function' ) {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.INVALID_FILE
		);
	}

	const fileName = String( file.name ?? '' ).trim();

	if ( ! hasSupportedExtension( fileName ) ) {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.UNSUPPORTED_FILE
		);
	}

	if ( Number.isFinite( file.size ) && file.size > MAX_DATA_FILE_BYTES ) {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.FILE_TOO_LARGE
		);
	}

	let text;

	try {
		text = await file.text();
	} catch {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.READ_FAILED
		);
	}

	text = String( text ?? '' ).replace( /^\uFEFF/, '' );

	if ( ! text.trim() ) {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.EMPTY_FILE
		);
	}

	if ( text.includes( '\0' ) ) {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.INVALID_FILE
		);
	}

	const rows = parseTabularText( text );
	const rowCount = countNonemptyDataRows( rows );
	const columnCount = Math.max( 0, ...rows.map( ( row ) => row.length ) );

	if ( rowCount > MAX_DATA_FILE_ROWS ) {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.TOO_MANY_ROWS
		);
	}

	if ( columnCount > MAX_DATA_FILE_COLUMNS ) {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.TOO_MANY_COLUMNS
		);
	}

	if ( rows.length * columnCount > MAX_DATA_FILE_CELLS ) {
		throw new DataFileImportError(
			DATA_FILE_IMPORT_ERROR_CODES.TOO_MANY_CELLS
		);
	}

	return {
		fileName,
		text,
		rowCount,
		columnCount,
	};
}
