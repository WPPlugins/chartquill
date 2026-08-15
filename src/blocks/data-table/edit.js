import {
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	Notice,
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { useEffect, useMemo } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import {
	isSupportedChartDocument,
	normalizeChartDocument,
} from '../../chart/chart-document';
import { getChartBlockReferences } from '../../chart/chart-tag';
import { normalizeTablePresentation } from './presentation';
import './editor.scss';

const INSERTER_PREVIEW_DOCUMENT = {
	content: {
		unit: '$M',
	},
	encoding: {
		x: 'quarter',
		y: 'north',
	},
	data: {
		columns: [
			{
				id: 'quarter',
				label: __( 'Quarter', 'chartquill' ),
				type: 'string',
			},
			{
				id: 'north',
				label: __( 'North', 'chartquill' ),
				type: 'number',
			},
			{
				id: 'south',
				label: __( 'South', 'chartquill' ),
				type: 'number',
			},
		],
		rows: [
			{ quarter: 'Q1', north: 42, south: 31 },
			{ quarter: 'Q2', north: 58, south: 47 },
			{ quarter: 'Q3', north: 72, south: 64 },
		],
	},
};

function TablePreview( { caption, document, showCaption } ) {
	const unit = document.content.unit;
	const x = document.encoding.x;
	const y = document.encoding.y;

	return (
		<div className="chartquill-data-table__scroll">
			<table className="chartquill-data-table">
				<caption
					className={
						showCaption
							? 'chartquill-data-table__caption'
							: 'screen-reader-text'
					}
				>
					{ caption || __( 'Chart data table', 'chartquill' ) }
				</caption>
				<thead>
					<tr>
						{ document.data.columns.map( ( column ) => (
							<th key={ column.id } scope="col">
								{ column.label }
								{ column.id === y && unit
									? ' (' + unit + ')'
									: '' }
							</th>
						) ) }
					</tr>
				</thead>
				<tbody>
					{ document.data.rows.map( ( row, rowIndex ) => (
						<tr key={ rowIndex }>
							{ document.data.columns.map( ( column ) =>
								column.id === x ? (
									<th key={ column.id } scope="row">
										{ String( row[ column.id ] ?? '' ) }
									</th>
								) : (
									<td key={ column.id }>
										{ String( row[ column.id ] ?? '' ) }
									</td>
								)
							) }
						</tr>
					) ) }
				</tbody>
			</table>
		</div>
	);
}

function InserterTablePreview() {
	const blockProps = useBlockProps( {
		className:
			'chartquill-data-table--comfortable chartquill-data-table__inserter-preview',
	} );

	return (
		<div { ...blockProps }>
			<TablePreview
				caption={ __( 'Quarterly revenue by region', 'chartquill' ) }
				document={ INSERTER_PREVIEW_DOCUMENT }
				showCaption
			/>
		</div>
	);
}

function DataTableEditor( { attributes, setAttributes } ) {
	const presentation = normalizeTablePresentation( attributes.presentation );
	const blockProps = useBlockProps( {
		className: 'chartquill-data-table--' + presentation.density,
	} );
	const blocks = useSelect(
		( select ) => select( blockEditorStore ).getBlocks(),
		[]
	);
	const references = useMemo(
		() => getChartBlockReferences( blocks ),
		[ blocks ]
	);
	const linkableReferences = useMemo(
		() => references.filter( ( reference ) => reference.chartTag ),
		[ references ]
	);
	const selected = linkableReferences.find(
		( reference ) => reference.chartTag === attributes.chartTag
	);
	const snapshotIsSupported = isSupportedChartDocument(
		attributes.chartDocumentSnapshot
	);
	const snapshot = snapshotIsSupported
		? normalizeChartDocument( attributes.chartDocumentSnapshot )
		: null;
	const selectedSignature = selected?.chartDocument
		? JSON.stringify( selected.chartDocument )
		: '';
	const snapshotSignature = snapshot
		? JSON.stringify( attributes.chartDocumentSnapshot )
		: '';

	useEffect( () => {
		if ( ! attributes.chartTag && linkableReferences.length === 1 ) {
			setAttributes( {
				chartTag: linkableReferences[ 0 ].chartTag,
				chartDocumentSnapshot: linkableReferences[ 0 ].chartDocument,
			} );
		}
	}, [ attributes.chartTag, linkableReferences, setAttributes ] );

	useEffect( () => {
		if (
			selected?.chartDocument &&
			selectedSignature !== snapshotSignature
		) {
			setAttributes( {
				chartDocumentSnapshot: selected.chartDocument,
			} );
		}
	}, [
		selected?.chartDocument,
		selectedSignature,
		setAttributes,
		snapshotSignature,
	] );

	const sourceOptions = [
		{
			label: __( 'Choose a chart', 'chartquill' ),
			value: '',
		},
		...linkableReferences.map( ( reference ) => ( {
			label: reference.title + ' (' + reference.chartTag + ')',
			value: reference.chartTag,
		} ) ),
	];

	if (
		attributes.chartTag &&
		! linkableReferences.some(
			( reference ) => reference.chartTag === attributes.chartTag
		)
	) {
		sourceOptions.push( {
			label:
				attributes.chartTag +
				' — ' +
				__( 'saved snapshot', 'chartquill' ),
			value: attributes.chartTag,
		} );
	}

	const changeSource = ( chartTag ) => {
		const reference = linkableReferences.find(
			( item ) => item.chartTag === chartTag
		);

		setAttributes( {
			chartTag,
			chartDocumentSnapshot:
				reference?.chartDocument || attributes.chartDocumentSnapshot,
		} );
	};

	const updatePresentation = ( changes ) => {
		setAttributes( {
			presentation: normalizeTablePresentation( {
				...presentation,
				...changes,
			} ),
		} );
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Data source', 'chartquill' ) }>
					<SelectControl
						label={ __( 'Chart tag', 'chartquill' ) }
						help={ __(
							'Choose a ChartQuill chart in this post. The table keeps its last synchronized data if the chart is later removed.',
							'chartquill'
						) }
						value={ attributes.chartTag }
						options={ sourceOptions }
						onChange={ changeSource }
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
				</PanelBody>
				<PanelBody
					title={ __( 'Table presentation', 'chartquill' ) }
					initialOpen={ false }
				>
					<TextControl
						label={ __( 'Caption', 'chartquill' ) }
						value={ attributes.caption }
						placeholder={
							snapshot?.content.title
								? sprintf(
										/* translators: %s: chart title. */
										__( 'Data table for %s', 'chartquill' ),
										snapshot.content.title
								  )
								: __( 'Chart data table', 'chartquill' )
						}
						onChange={ ( caption ) => setAttributes( { caption } ) }
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
					<ToggleControl
						label={ __( 'Show caption', 'chartquill' ) }
						checked={ presentation.showCaption }
						onChange={ ( showCaption ) =>
							updatePresentation( { showCaption } )
						}
						__nextHasNoMarginBottom
					/>
					<SelectControl
						label={ __( 'Density', 'chartquill' ) }
						value={ presentation.density }
						options={ [
							{
								label: __( 'Comfortable', 'chartquill' ),
								value: 'comfortable',
							},
							{
								label: __( 'Compact', 'chartquill' ),
								value: 'compact',
							},
						] }
						onChange={ ( density ) =>
							updatePresentation( { density } )
						}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
					<p className="components-base-control__help">
						{ __(
							'Choose the table design in the block Styles panel.',
							'chartquill'
						) }
					</p>
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				{ selected && snapshot && (
					<div className="chartquill-data-table__connection is-connected">
						<strong>
							{ sprintf(
								/* translators: %s: source chart title. */
								__( 'Connected to %s', 'chartquill' ),
								selected.title
							) }
						</strong>
						<span>
							{ sprintf(
								/* translators: %s: readable chart tag. */
								__(
									'Tag: %s. Chart changes synchronize automatically.',
									'chartquill'
								),
								selected.chartTag
							) }
						</span>
					</div>
				) }
				{ ! selected && snapshot && (
					<div className="chartquill-data-table__connection is-disconnected">
						<strong>
							{ attributes.chartTag
								? __( 'Saved table snapshot', 'chartquill' )
								: __( 'Choose a source chart', 'chartquill' ) }
						</strong>
						<span>
							{ attributes.chartTag
								? sprintf(
										/* translators: %s: missing chart tag. */
										__(
											'The source chart “%s” is not in this post. The last synchronized data will keep publishing.',
											'chartquill'
										),
										attributes.chartTag
								  )
								: __(
										'Select a ChartQuill chart in this post. The table will synchronize its accessible data.',
										'chartquill'
								  ) }
						</span>
					</div>
				) }
				{ snapshot ? (
					<TablePreview
						caption={ attributes.caption }
						document={ snapshot }
						showCaption={ presentation.showCaption }
					/>
				) : (
					<Notice status="info" isDismissible={ false }>
						{ __(
							'Add a ChartQuill chart to this post, then choose its tag here.',
							'chartquill'
						) }
					</Notice>
				) }
			</div>
		</>
	);
}

export default function Edit( props ) {
	return props.attributes.chartTag === '__inserter-preview__' ? (
		<InserterTablePreview />
	) : (
		<DataTableEditor { ...props } />
	);
}
