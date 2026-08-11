import { Button, DropdownMenu, Modal, Notice } from '@wordpress/components';
import { useEffect, useMemo, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';

import {
	addDataGridColumn,
	addDataGridRow,
	insertDataGridColumn,
	insertDataGridRow,
	isTabularClipboardText,
	parseDataGrid,
	pasteDataGrid,
	removeDataGridColumn,
	removeDataGridRow,
	serializeDataGrid,
	updateDataGridCell,
} from './data-grid';
import {
	DATA_FILE_IMPORT_ERROR_CODES,
	MAX_DATA_FILE_BYTES,
	readDataFile,
} from './data-file-import';

function getFileImportErrorMessage( error ) {
	switch ( error?.code ) {
		case DATA_FILE_IMPORT_ERROR_CODES.UNSUPPORTED_FILE:
			return __(
				'Choose a file with a .csv or .tsv extension.',
				'chartquill'
			);
		case DATA_FILE_IMPORT_ERROR_CODES.FILE_TOO_LARGE:
			return sprintf(
				/* translators: %d: maximum file size in megabytes. */
				__( 'Choose a file smaller than %d MB.', 'chartquill' ),
				MAX_DATA_FILE_BYTES / ( 1024 * 1024 )
			);
		case DATA_FILE_IMPORT_ERROR_CODES.EMPTY_FILE:
			return __( 'The selected file is empty.', 'chartquill' );
		case DATA_FILE_IMPORT_ERROR_CODES.TOO_MANY_ROWS:
			return __(
				'The selected file has too many data rows for the chart editor.',
				'chartquill'
			);
		case DATA_FILE_IMPORT_ERROR_CODES.TOO_MANY_COLUMNS:
			return __(
				'The selected file has too many columns for the chart editor.',
				'chartquill'
			);
		case DATA_FILE_IMPORT_ERROR_CODES.TOO_MANY_CELLS:
			return __(
				'The selected file contains too many cells for the chart editor.',
				'chartquill'
			);
		case DATA_FILE_IMPORT_ERROR_CODES.READ_FAILED:
			return __(
				'The selected file could not be read. Try saving it again as UTF-8 CSV or TSV.',
				'chartquill'
			);
		default:
			return __(
				'The selected file is not a readable CSV or TSV file.',
				'chartquill'
			);
	}
}

function GridOptionsMenu( { controls, label } ) {
	return (
		<DropdownMenu
			className="chartquill-data-grid__options"
			controls={ controls }
			icon={ null }
			label={ label }
			toggleProps={ {
				children: <span aria-hidden="true">&#8942;</span>,
				size: 'small',
				variant: 'tertiary',
			} }
		/>
	);
}

export default function DataGridEditor( {
	dirty,
	error,
	hasExternalChange,
	onApply,
	onCancel,
	onChange,
	onLoadUpdated,
	text,
} ) {
	const rows = useMemo( () => parseDataGrid( text ), [ text ] );
	const cellRefs = useRef( new Map() );
	const fileInputRef = useRef( null );
	const [ focusTarget, setFocusTarget ] = useState( null );
	const [ fileImportNotice, setFileImportNotice ] = useState( null );
	const commit = ( nextRows ) => onChange( serializeDataGrid( nextRows ) );
	const width = rows[ 0 ]?.length || 0;

	useEffect( () => {
		if ( ! focusTarget ) {
			return;
		}

		const input = cellRefs.current.get( focusTarget.join( ':' ) );

		if ( input ) {
			input.focus();
			input.select();
			setFocusTarget( null );
		}
	}, [ focusTarget, rows ] );

	const rememberCell = ( rowIndex, columnIndex, input ) => {
		const key = `${ rowIndex }:${ columnIndex }`;

		if ( input ) {
			cellRefs.current.set( key, input );
		} else {
			cellRefs.current.delete( key );
		}
	};

	const focusCell = ( rowIndex, columnIndex ) => {
		const targetRow = Math.max( 0, Math.min( rowIndex, rows.length - 1 ) );
		const targetColumn = Math.max( 0, Math.min( columnIndex, width - 1 ) );
		const input = cellRefs.current.get(
			`${ targetRow }:${ targetColumn }`
		);

		if ( input ) {
			input.focus();
			input.select();
		}
	};

	const commitAndFocus = ( nextRows, rowIndex, columnIndex ) => {
		commit( nextRows );
		setFocusTarget( [ rowIndex, columnIndex ] );
	};

	const handleKeyDown = ( event, rowIndex, columnIndex ) => {
		if ( event.key === 'Enter' ) {
			event.preventDefault();
			const nextRow = rowIndex + ( event.shiftKey ? -1 : 1 );

			if ( nextRow >= rows.length ) {
				commitAndFocus(
					addDataGridRow( rows ),
					rows.length,
					columnIndex
				);
				return;
			}

			focusCell( nextRow, columnIndex );
			return;
		}

		if ( event.key === 'ArrowUp' || event.key === 'ArrowDown' ) {
			event.preventDefault();
			focusCell(
				rowIndex + ( event.key === 'ArrowUp' ? -1 : 1 ),
				columnIndex
			);
			return;
		}

		if (
			event.key === 'ArrowLeft' &&
			event.currentTarget.selectionStart === 0
		) {
			event.preventDefault();
			focusCell( rowIndex, columnIndex - 1 );
		}

		if (
			event.key === 'ArrowRight' &&
			event.currentTarget.selectionEnd ===
				event.currentTarget.value.length
		) {
			event.preventDefault();
			focusCell( rowIndex, columnIndex + 1 );
		}
	};

	const handlePaste = ( event, rowIndex, columnIndex ) => {
		const clipboardText =
			event.clipboardData?.getData( 'text/plain' ) || '';

		if ( ! isTabularClipboardText( clipboardText ) ) {
			return;
		}

		event.preventDefault();
		commitAndFocus(
			pasteDataGrid( rows, rowIndex, columnIndex, clipboardText ),
			rowIndex,
			columnIndex
		);
	};

	const handleFileImport = async ( event ) => {
		const input = event.currentTarget;
		const file = input.files?.[ 0 ];

		if ( ! file ) {
			return;
		}

		try {
			const imported = await readDataFile( file );
			const rowSummary = sprintf(
				/* translators: %d: number of imported data rows. */
				_n(
					'%d data row',
					'%d data rows',
					imported.rowCount,
					'chartquill'
				),
				imported.rowCount
			);
			const columnSummary = sprintf(
				/* translators: %d: number of imported columns. */
				_n(
					'%d column',
					'%d columns',
					imported.columnCount,
					'chartquill'
				),
				imported.columnCount
			);

			onChange( imported.text );
			setFileImportNotice( {
				status: 'success',
				message: sprintf(
					/* translators: 1: imported file name, 2: data-row count, 3: column count. */
					__(
						'Imported “%1$s”: %2$s and %3$s. Review the grid, then choose Apply data.',
						'chartquill'
					),
					imported.fileName,
					rowSummary,
					columnSummary
				),
			} );
		} catch ( importError ) {
			setFileImportNotice( {
				status: 'error',
				message: getFileImportErrorMessage( importError ),
			} );
		} finally {
			input.value = '';
		}
	};

	const renderInput = ( cell, rowIndex, columnIndex, ariaLabel ) => (
		<input
			aria-label={ ariaLabel }
			ref={ ( input ) => rememberCell( rowIndex, columnIndex, input ) }
			type="text"
			value={ cell }
			onChange={ ( event ) =>
				commit(
					updateDataGridCell(
						rows,
						rowIndex,
						columnIndex,
						event.target.value
					)
				)
			}
			onKeyDown={ ( event ) =>
				handleKeyDown( event, rowIndex, columnIndex )
			}
			onPaste={ ( event ) => handlePaste( event, rowIndex, columnIndex ) }
		/>
	);

	return (
		<Modal
			className="chartquill-data-grid-modal"
			title={ __( 'Edit chart data', 'chartquill' ) }
			onRequestClose={ onCancel }
			shouldCloseOnClickOutside={ false }
			size="large"
		>
			<p id="chartquill-data-grid-help">
				{ __(
					'Edit cells directly, paste spreadsheet/CSV rows into any cell, or import a CSV/TSV file. Use Tab across cells and Enter down a column. Nothing changes on the chart until you apply the data.',
					'chartquill'
				) }
			</p>
			<div className="chartquill-data-grid__import">
				<input
					ref={ fileInputRef }
					accept=".csv,.tsv,text/csv,text/tab-separated-values"
					className="screen-reader-text"
					type="file"
					onChange={ handleFileImport }
				/>
				<Button
					variant="secondary"
					onClick={ () => fileInputRef.current?.click() }
				>
					{ __( 'Import CSV/TSV file', 'chartquill' ) }
				</Button>
				<span>
					{ __(
						'Files stay in your browser and are not uploaded to a service.',
						'chartquill'
					) }
				</span>
			</div>
			{ fileImportNotice && (
				<Notice
					status={ fileImportNotice.status }
					isDismissible
					onDismiss={ () => setFileImportNotice( null ) }
				>
					{ fileImportNotice.message }
				</Notice>
			) }
			{ hasExternalChange && (
				<Notice status="warning" isDismissible={ false }>
					<p>
						{ __(
							'Saved chart data changed while this editor was open. Your draft is still here. Load the updated data or explicitly replace it with this draft.',
							'chartquill'
						) }
					</p>
					<Button variant="secondary" onClick={ onLoadUpdated }>
						{ __( 'Load updated data', 'chartquill' ) }
					</Button>
				</Notice>
			) }
			<div
				aria-label={ __( 'Chart data grid', 'chartquill' ) }
				className="chartquill-data-grid__scroll"
				role="region"
				tabIndex={ 0 }
			>
				<table
					aria-describedby="chartquill-data-grid-help"
					className="chartquill-data-grid"
				>
					<caption className="screen-reader-text">
						{ __( 'Editable chart data', 'chartquill' ) }
					</caption>
					<thead>
						<tr>
							<th
								className="chartquill-data-grid__corner"
								scope="col"
							>
								<span className="screen-reader-text">
									{ __( 'Row actions', 'chartquill' ) }
								</span>
							</th>
							{ rows[ 0 ].map( ( cell, columnIndex ) => (
								<th key={ columnIndex } scope="col">
									<div className="chartquill-data-grid__heading">
										{ renderInput(
											cell,
											0,
											columnIndex,
											sprintf(
												/* translators: %d: column number. */
												__(
													'Column %d heading',
													'chartquill'
												),
												columnIndex + 1
											)
										) }
										<GridOptionsMenu
											label={ sprintf(
												/* translators: %d: column number. */
												__(
													'Column %d options',
													'chartquill'
												),
												columnIndex + 1
											) }
											controls={ [
												{
													title: __(
														'Insert column before',
														'chartquill'
													),
													onClick: () =>
														commitAndFocus(
															insertDataGridColumn(
																rows,
																columnIndex
															),
															0,
															columnIndex
														),
												},
												{
													title: __(
														'Insert column after',
														'chartquill'
													),
													onClick: () =>
														commitAndFocus(
															insertDataGridColumn(
																rows,
																columnIndex + 1
															),
															0,
															columnIndex + 1
														),
												},
												...( width > 2
													? [
															{
																title: __(
																	'Remove column',
																	'chartquill'
																),
																onClick: () =>
																	commit(
																		removeDataGridColumn(
																			rows,
																			columnIndex
																		)
																	),
															},
													  ]
													: [] ),
											] }
										/>
									</div>
								</th>
							) ) }
						</tr>
					</thead>
					<tbody>
						{ rows.slice( 1 ).map( ( row, dataRowIndex ) => {
							const rowIndex = dataRowIndex + 1;

							return (
								<tr key={ rowIndex }>
									<th scope="row">
										<div className="chartquill-data-grid__row-heading">
											<span>
												{ sprintf(
													/* translators: %d: data row number. */
													__(
														'Row %d',
														'chartquill'
													),
													rowIndex
												) }
											</span>
											<GridOptionsMenu
												label={ sprintf(
													/* translators: %d: data row number. */
													__(
														'Row %d options',
														'chartquill'
													),
													rowIndex
												) }
												controls={ [
													{
														title: __(
															'Insert row before',
															'chartquill'
														),
														onClick: () =>
															commitAndFocus(
																insertDataGridRow(
																	rows,
																	rowIndex
																),
																rowIndex,
																0
															),
													},
													{
														title: __(
															'Insert row after',
															'chartquill'
														),
														onClick: () =>
															commitAndFocus(
																insertDataGridRow(
																	rows,
																	rowIndex + 1
																),
																rowIndex + 1,
																0
															),
													},
													...( rows.length > 2
														? [
																{
																	title: __(
																		'Remove row',
																		'chartquill'
																	),
																	onClick:
																		() =>
																			commit(
																				removeDataGridRow(
																					rows,
																					rowIndex
																				)
																			),
																},
														  ]
														: [] ),
												] }
											/>
										</div>
									</th>
									{ row.map( ( cell, columnIndex ) => (
										<td key={ columnIndex }>
											{ renderInput(
												cell,
												rowIndex,
												columnIndex,
												sprintf(
													/* translators: 1: data row number, 2: column heading. */
													__(
														'Row %1$d, %2$s',
														'chartquill'
													),
													rowIndex,
													rows[ 0 ][ columnIndex ] ||
														sprintf(
															/* translators: %d: column number. */
															__(
																'Column %d',
																'chartquill'
															),
															columnIndex + 1
														)
												)
											) }
										</td>
									) ) }
								</tr>
							);
						} ) }
					</tbody>
				</table>
			</div>
			<div className="chartquill-data-grid__actions">
				<Button
					variant="secondary"
					onClick={ () =>
						commitAndFocus( addDataGridRow( rows ), rows.length, 0 )
					}
				>
					{ __( 'Add row', 'chartquill' ) }
				</Button>
				<Button
					variant="secondary"
					onClick={ () =>
						commitAndFocus( addDataGridColumn( rows ), 0, width )
					}
				>
					{ __( 'Add column', 'chartquill' ) }
				</Button>
			</div>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="chartquill-data-grid__footer">
				<Button variant="tertiary" onClick={ onCancel }>
					{ __( 'Cancel', 'chartquill' ) }
				</Button>
				<Button
					disabled={ ! dirty }
					variant="primary"
					onClick={ () => onApply( hasExternalChange ) }
				>
					{ hasExternalChange
						? __( 'Replace with my data', 'chartquill' )
						: __( 'Apply data', 'chartquill' ) }
				</Button>
			</div>
		</Modal>
	);
}
