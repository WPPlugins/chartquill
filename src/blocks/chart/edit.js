import {
	ColorPaletteControl,
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import {
	Button,
	Notice,
	PanelBody,
	SelectControl,
	TextareaControl,
	TextControl,
	ToggleControl,
	Tooltip,
} from '@wordpress/components';
import {
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';
import { __, _n, sprintf } from '@wordpress/i18n';

import {
	CHART_DOCUMENT_ERROR_CODES,
	isSupportedChartDocument,
	normalizeChartDocument,
	validateChartDocument,
} from '../../chart/chart-document';
import { isCompactChartDocument } from '../../chart/compact';
import {
	chartDocumentToDelimitedText,
	prepareChartDocumentFromDelimitedText,
} from '../../chart/delimited-data';
import {
	createLinkedDataTableAttributes,
	getLinkedDataTableBlocks,
	isChartDocumentSnapshotCurrent,
} from '../../chart/chart-links';
import {
	flattenBlocks,
	getChartBlockReferences,
	getResolvedChartTags,
	resolveRequestedChartTag,
	sanitizeChartTag,
} from '../../chart/chart-tag';
import {
	getPresentationExtensionVersion,
	subscribePresentationExtensions,
} from '../../chart/presentation-extensions';
import { getEditorControlExtensions } from '../../chart/editor-control-extensions';
import { renderChartDocument } from '../../chart/plot-adapter';
import {
	getRecipeModeExtension,
	getRecipeModeExtensionVersion,
	subscribeRecipeModeExtensions,
} from '../../chart/recipe-mode-extensions';
import {
	getChartFamilies,
	getChartFamilyDefinition,
	getChartSubtype,
	getChartSubtypeForDocument,
	getChartSubtypes,
	getChartSubtypeRegistryVersion,
	subscribeChartSubtypes,
} from './chart-type-registry';
import ChartFamilyPreview from './inserter-preview';
import { createResponsiveChartRenderer } from '../../chart/responsive-renderer';
import { BAR_RECIPE_ERROR_CODES } from '../../chart/recipes/bar';
import { HEATMAP_RECIPE_ERROR_CODES } from '../../chart/recipes/heatmap';
import { HISTOGRAM_RECIPE_ERROR_CODES } from '../../chart/recipes/histogram';
import { LINE_RECIPE_ERROR_CODES } from '../../chart/recipes/line';
import { PIE_RECIPE_ERROR_CODES } from '../../chart/recipes/pie';
import { SCATTER_RECIPE_ERROR_CODES } from '../../chart/recipes/scatter';
import {
	commitDataDraft,
	createDataDraftState,
	discardDataDraft,
	editDataDraft,
	syncDataDraft,
} from './data-draft';
import {
	commitChartData,
	convertPremiumModeToFree,
	getFreeFallbackMode,
	isChartModeAvailable,
	isPremiumChartMode,
	isSampleChartDocument,
	isSeriesRequired,
	shouldShowUnsupportedDocumentNotice,
	supportsSeries,
	switchChartFamily,
	switchChartSubtype,
	usesSeriesColors,
} from './editor-model';
import DataGridEditor from './data-grid-editor';
import { getUpgradeUrl } from './editor-settings';
import InspectorSection from './inspector-section';
import './editor.scss';

function getDataErrorMessage( error ) {
	switch ( error?.code ) {
		case CHART_DOCUMENT_ERROR_CODES.EMPTY_INPUT:
			return __(
				'Paste a header row and at least one data row.',
				'chartquill'
			);
		case CHART_DOCUMENT_ERROR_CODES.INVALID_SHAPE:
			return __(
				'Paste at least two columns and one data row.',
				'chartquill'
			);
		case CHART_DOCUMENT_ERROR_CODES.EMPTY_ROWS:
			return __( 'Paste at least one non-empty data row.', 'chartquill' );
		case CHART_DOCUMENT_ERROR_CODES.MISSING_NUMERIC_COLUMN:
			return __(
				'Include at least one column containing only numeric values.',
				'chartquill'
			);
		default:
			return __( 'The pasted data could not be read.', 'chartquill' );
	}
}

function getValidationMessage( errors, document ) {
	if ( errors.includes( CHART_DOCUMENT_ERROR_CODES.UNSUPPORTED_SCHEMA ) ) {
		return __(
			'This chart was created with a newer ChartQuill data format. Update ChartQuill before editing it.',
			'chartquill'
		);
	}

	if ( errors.includes( CHART_DOCUMENT_ERROR_CODES.UNSUPPORTED_RECIPE ) ) {
		return __(
			'This chart type is not available in this version of ChartQuill. Its data and settings have been preserved.',
			'chartquill'
		);
	}
	if ( document ) {
		const recipe = document.recipe;
		const message = getRecipeModeExtension(
			recipe.id,
			recipe.version,
			recipe.options.mode
		)?.metadata?.getValidationMessage?.( errors );
		if ( message ) {
			return message;
		}
	}

	if (
		errors.includes( CHART_DOCUMENT_ERROR_CODES.MISSING_NUMERIC_COLUMN )
	) {
		return __( 'The value field must be a numeric column.', 'chartquill' );
	}

	if (
		errors.includes( CHART_DOCUMENT_ERROR_CODES.MISSING_NUMERIC_VALUES )
	) {
		return __(
			'The value column does not contain a usable number.',
			'chartquill'
		);
	}

	if ( errors.includes( CHART_DOCUMENT_ERROR_CODES.MISSING_SERIES_COLUMN ) ) {
		return __(
			'Choose a series column for this grouped chart.',
			'chartquill'
		);
	}

	if ( errors.includes( CHART_DOCUMENT_ERROR_CODES.MISSING_SERIES_VALUES ) ) {
		return __(
			'The series column does not contain a usable value.',
			'chartquill'
		);
	}

	if (
		errors.includes( CHART_DOCUMENT_ERROR_CODES.DUPLICATE_SERIES_CATEGORY )
	) {
		return __(
			'Each category and series combination must appear only once.',
			'chartquill'
		);
	}

	if ( errors.includes( CHART_DOCUMENT_ERROR_CODES.TOO_MANY_SERIES ) ) {
		return __(
			'Grouped charts currently support up to eight series.',
			'chartquill'
		);
	}

	if (
		errors.includes( CHART_DOCUMENT_ERROR_CODES.MISSING_CATEGORY_VALUES )
	) {
		return __( 'Every chart row needs a category value.', 'chartquill' );
	}

	if ( errors.includes( BAR_RECIPE_ERROR_CODES.INVALID_VALUES ) ) {
		return __(
			'Every bar-chart row needs a usable numeric value.',
			'chartquill'
		);
	}

	if (
		errors.includes( HISTOGRAM_RECIPE_ERROR_CODES.MISSING_VALUE_COLUMN )
	) {
		return __(
			'Choose a numeric column for this histogram.',
			'chartquill'
		);
	}

	if ( errors.includes( HISTOGRAM_RECIPE_ERROR_CODES.INVALID_VALUES ) ) {
		return __(
			'Every histogram row needs a usable numeric value.',
			'chartquill'
		);
	}

	if (
		errors.includes( HEATMAP_RECIPE_ERROR_CODES.MISSING_X_COLUMN ) ||
		errors.includes( HEATMAP_RECIPE_ERROR_CODES.MISSING_Y_COLUMN )
	) {
		return __(
			'Choose two different category columns for this heatmap.',
			'chartquill'
		);
	}

	if ( errors.includes( HEATMAP_RECIPE_ERROR_CODES.MISSING_VALUE_COLUMN ) ) {
		return __(
			'Choose a numeric color-value column for this heatmap.',
			'chartquill'
		);
	}

	if ( errors.includes( HEATMAP_RECIPE_ERROR_CODES.INVALID_VALUES ) ) {
		return __(
			'Every heatmap row needs two categories and a usable numeric value.',
			'chartquill'
		);
	}

	if ( errors.includes( HEATMAP_RECIPE_ERROR_CODES.DUPLICATE_CELL ) ) {
		return __(
			'Each heatmap category combination must appear only once.',
			'chartquill'
		);
	}

	if ( errors.includes( CHART_DOCUMENT_ERROR_CODES.NEGATIVE_VALUES ) ) {
		return __(
			'Stacked charts require nonnegative values in this release.',
			'chartquill'
		);
	}

	if ( errors.includes( CHART_DOCUMENT_ERROR_CODES.NO_POSITIVE_VALUES ) ) {
		return __(
			'Include at least one value greater than zero.',
			'chartquill'
		);
	}

	if ( errors.includes( BAR_RECIPE_ERROR_CODES.ZERO_CATEGORY_TOTAL ) ) {
		return __(
			'Every normalized stacked category needs a total greater than zero.',
			'chartquill'
		);
	}

	if ( errors.includes( 'bullet-missing-columns' ) ) {
		return __(
			'Choose numeric target and three qualitative-range columns for this bullet chart.',
			'chartquill'
		);
	}

	if ( errors.includes( 'bullet-invalid-values' ) ) {
		return __(
			'Every bullet-chart row needs a category and usable numeric values.',
			'chartquill'
		);
	}

	if ( errors.includes( 'bullet-invalid-ranges' ) ) {
		return __(
			'Bullet-chart ranges must be nonnegative and progress from the first range to the third.',
			'chartquill'
		);
	}

	if ( errors.includes( 'diverging-values-out-of-range' ) ) {
		return __(
			'Diverging Likert values must be between -1 and 1, where 1 represents 100%.',
			'chartquill'
		);
	}

	if ( errors.includes( 'diverging-category-total-exceeds-one' ) ) {
		return __(
			'The absolute response shares in each Likert category cannot total more than 100%.',
			'chartquill'
		);
	}

	if (
		errors.includes( LINE_RECIPE_ERROR_CODES.MISSING_X_COLUMN ) ||
		errors.includes( LINE_RECIPE_ERROR_CODES.MISSING_Y_COLUMN )
	) {
		return __(
			'Choose usable horizontal and numeric value columns for this line chart.',
			'chartquill'
		);
	}

	if ( errors.includes( LINE_RECIPE_ERROR_CODES.INVALID_VALUES ) ) {
		return __(
			'Every line-chart row needs usable horizontal and numeric values.',
			'chartquill'
		);
	}
	if ( errors.includes( LINE_RECIPE_ERROR_CODES.SPARKLINE_SINGLE_SERIES ) ) {
		return __(
			'A sparkline shows one series. Use a single-series dataset, or choose Line to compare several series.',
			'chartquill'
		);
	}
	if ( errors.includes( LINE_RECIPE_ERROR_CODES.SPARKLINE_TOO_FEW_VALUES ) ) {
		return __(
			'Add at least two values to show a sparkline trend.',
			'chartquill'
		);
	}

	if ( errors.includes( LINE_RECIPE_ERROR_CODES.DUPLICATE_X_SERIES ) ) {
		return __(
			'Each line series can contain only one value at each horizontal position.',
			'chartquill'
		);
	}

	if (
		errors.includes( SCATTER_RECIPE_ERROR_CODES.MISSING_X_COLUMN ) ||
		errors.includes( SCATTER_RECIPE_ERROR_CODES.MISSING_Y_COLUMN )
	) {
		return __(
			'Scatter plots require two different numeric columns.',
			'chartquill'
		);
	}

	if ( errors.includes( SCATTER_RECIPE_ERROR_CODES.INVALID_VALUES ) ) {
		return __(
			'Every scatter-plot row needs two usable numeric values.',
			'chartquill'
		);
	}

	if ( errors.includes( 'scatter-trend-insufficient-distinct-x-values' ) ) {
		return __(
			'A trend line needs at least two different horizontal values.',
			'chartquill'
		);
	}
	if (
		errors.includes( LINE_RECIPE_ERROR_CODES.MISSING_SERIES_COLUMN ) ||
		errors.includes( SCATTER_RECIPE_ERROR_CODES.MISSING_SERIES_COLUMN )
	) {
		return __( 'Choose an available series column.', 'chartquill' );
	}
	if ( errors.includes( 'area-series-unsupported' ) ) {
		return __(
			'Area charts currently support one series. Clear the series column to continue.',
			'chartquill'
		);
	}

	if (
		errors.includes( LINE_RECIPE_ERROR_CODES.MISSING_SERIES_VALUES ) ||
		errors.includes( SCATTER_RECIPE_ERROR_CODES.MISSING_SERIES_VALUES )
	) {
		return __(
			'Every row needs a value in the selected series column.',
			'chartquill'
		);
	}

	if (
		errors.includes( LINE_RECIPE_ERROR_CODES.TOO_MANY_SERIES ) ||
		errors.includes( SCATTER_RECIPE_ERROR_CODES.TOO_MANY_SERIES )
	) {
		return __(
			'Charts currently support up to eight series.',
			'chartquill'
		);
	}

	if (
		errors.includes( PIE_RECIPE_ERROR_CODES.BLANK_CATEGORY ) ||
		errors.includes( PIE_RECIPE_ERROR_CODES.INVALID_VALUE )
	) {
		return __(
			'Every pie-chart row needs a category and a numeric value.',
			'chartquill'
		);
	}

	if ( errors.includes( PIE_RECIPE_ERROR_CODES.DUPLICATE_CATEGORY ) ) {
		return __(
			'Each pie-chart category must appear only once.',
			'chartquill'
		);
	}

	if ( errors.includes( PIE_RECIPE_ERROR_CODES.NEGATIVE_VALUE ) ) {
		return __( 'Pie and donut values cannot be negative.', 'chartquill' );
	}

	if ( errors.includes( PIE_RECIPE_ERROR_CODES.NONPOSITIVE_TOTAL ) ) {
		return __(
			'Pie and donut charts need a positive total.',
			'chartquill'
		);
	}

	if ( errors.includes( PIE_RECIPE_ERROR_CODES.TOO_MANY_SLICES ) ) {
		return __(
			'Pie and donut charts support up to eight slices.',
			'chartquill'
		);
	}

	if ( errors.includes( CHART_DOCUMENT_ERROR_CODES.EMPTY_ROWS ) ) {
		return __( 'Paste data to create the chart.', 'chartquill' );
	}

	return errors.length
		? __( 'The chart data is not valid.', 'chartquill' )
		: '';
}

function ChartPreview( {
	chartDocument,
	fallbackAriaLabel,
	extensionVersion,
} ) {
	const mountRef = useRef();

	useLayoutEffect( () => {
		const mount = mountRef.current;

		if ( ! mount ) {
			return undefined;
		}

		const renderer = createResponsiveChartRenderer( {
			mount,
			render: ( { ownerDocument, width } ) =>
				renderChartDocument( chartDocument, {
					includeAdornment: true,
					fallbackAriaLabel,
					ownerDocument,
					width,
				} ),
		} );

		return () => renderer.destroy();
	}, [ chartDocument, extensionVersion, fallbackAriaLabel ] );

	return (
		<div
			className="chartquill-chart__plot"
			ref={ mountRef }
			data-chartquill-compact={
				isCompactChartDocument( chartDocument )
					? 'sparkline'
					: undefined
			}
		/>
	);
}

function EditorControlExtensions( { group, ...props } ) {
	const extensions = getEditorControlExtensions();

	return extensions.map( ( extension ) => {
		const Extension = extension.component;

		return <Extension key={ extension.id } { ...props } group={ group } />;
	} );
}

function ChartSubtypePicker( { familyId, onSelect } ) {
	const family = getChartFamilyDefinition( familyId );

	if ( ! family ) {
		return null;
	}

	const subtypes = getChartSubtypes( familyId );
	const upgradeUrl = getUpgradeUrl();
	const hasLockedChoices = subtypes.some(
		( subtype ) => ! subtype.available
	);

	return (
		<div className="chartquill-chart__subtype-picker">
			<div className="chartquill-chart__subtype-heading">
				<span className="chartquill-chart__subtype-family-icon">
					{ family.icon }
				</span>
				<div>
					<h3>
						{ sprintf(
							/* translators: %s: chart family name. */
							__( 'Choose a %s style', 'chartquill' ),
							family.title
						) }
					</h3>
					<p>{ family.description }</p>
				</div>
			</div>
			<div className="chartquill-chart__subtype-options">
				{ subtypes.map( ( subtype ) => {
					const linksToUpgrade =
						subtype.premium &&
						! subtype.available &&
						Boolean( upgradeUrl );

					const card = (
						<Button
							key={ subtype.id }
							className={ `chartquill-chart__subtype-option${
								linksToUpgrade ? ' is-upgrade-link' : ''
							}` }
							disabled={ ! subtype.available && ! linksToUpgrade }
							href={ linksToUpgrade ? upgradeUrl : undefined }
							target={ linksToUpgrade ? '_blank' : undefined }
							rel={
								linksToUpgrade
									? 'noopener noreferrer'
									: undefined
							}
							onClick={
								subtype.available
									? () => onSelect( subtype )
									: undefined
							}
							aria-label={
								linksToUpgrade
									? sprintf(
											/* translators: %s: premium chart style name. */
											__(
												'View ChartQuill Pro options for %s',
												'chartquill'
											),
											subtype.title
									  )
									: undefined
							}
						>
							<span className="chartquill-chart__subtype-icon">
								{ subtype.icon }
							</span>
							<span className="chartquill-chart__subtype-copy">
								<strong>{ subtype.title }</strong>
								{ subtype.premium && ! subtype.available && (
									<span className="chartquill-chart__pro-badge">
										{ __( 'Pro', 'chartquill' ) }
									</span>
								) }
								<small>{ subtype.description }</small>
							</span>
						</Button>
					);

					return linksToUpgrade ? (
						<Tooltip
							key={ subtype.id }
							text={ __( 'View Pro options', 'chartquill' ) }
						>
							{ card }
						</Tooltip>
					) : (
						card
					);
				} ) }
			</div>
			{ hasLockedChoices && (
				<p className="chartquill-chart__subtype-help">
					{ __(
						'Pro chart styles unlock here automatically when ChartQuill Pro is active.',
						'chartquill'
					) }
				</p>
			) }
		</div>
	);
}

function InserterChartPreview( { attributes } ) {
	const familyId =
		getChartFamilyDefinition( attributes.chartSetupFamily )?.id ||
		normalizeChartDocument( attributes.chartDocument ).recipe.id;
	const blockProps = useBlockProps();

	return (
		<div { ...blockProps }>
			<figure className="chartquill-chart__canvas chartquill-chart__canvas--inserter-preview">
				<ChartFamilyPreview familyId={ familyId } />
			</figure>
		</div>
	);
}

function ChartEditor( { attributes, clientId, setAttributes } ) {
	const isSupported = isSupportedChartDocument( attributes.chartDocument );
	const chartDocument = useMemo(
		() => normalizeChartDocument( attributes.chartDocument ),
		[ attributes.chartDocument ]
	);
	const [ extensionVersion, setExtensionVersion ] = useState( () =>
		getRecipeModeExtensionVersion()
	);
	const [ chartSubtypeRegistryVersion, setChartSubtypeRegistryVersion ] =
		useState( () => getChartSubtypeRegistryVersion() );
	const [ presentationExtensionVersion, setPresentationExtensionVersion ] =
		useState( () => getPresentationExtensionVersion() );
	const dataSignature = JSON.stringify( chartDocument.data );
	const validation = validateChartDocument( chartDocument );
	const [ dataDraft, setDataDraft ] = useState( () =>
		createDataDraftState(
			chartDocumentToDelimitedText( chartDocument ),
			dataSignature
		)
	);
	const [ dataError, setDataError ] = useState( '' );
	const [ reviewNarrative, setReviewNarrative ] = useState( false );
	const [ isGridOpen, setIsGridOpen ] = useState( false );
	const [ chartTagFeedback, setChartTagFeedback ] = useState( '' );
	const editorContext = useSelect(
		( select ) => {
			const editor = select( blockEditorStore );
			const rootClientId = editor.getBlockRootClientId( clientId );

			return {
				blockIndex: editor.getBlockIndex( clientId, rootClientId ),
				blocks: editor.getBlocks(),
				rootClientId,
			};
		},
		[ clientId ]
	);
	const { blockIndex, blocks, rootClientId } = editorContext;
	const { insertBlocks, selectBlock, updateBlockAttributes } =
		useDispatch( blockEditorStore );
	const chartReferences = useMemo(
		() => getChartBlockReferences( blocks ),
		[ blocks ]
	);
	const allBlocks = useMemo( () => flattenBlocks( blocks ), [ blocks ] );
	const currentChartTag = sanitizeChartTag( attributes.chartTag );
	const usedChartTags = useMemo(
		() =>
			chartReferences
				.filter( ( reference ) => reference.clientId !== clientId )
				.map( ( reference ) => reference.chartTag )
				.filter( Boolean ),
		[ chartReferences, clientId ]
	);
	const resolvedChartTags = useMemo(
		() => getResolvedChartTags( chartReferences ),
		[ chartReferences ]
	);
	const linkedDataTables = useMemo(
		() => getLinkedDataTableBlocks( blocks, currentChartTag ),
		[ blocks, currentChartTag ]
	);

	useEffect( () => {
		const nextTag =
			resolvedChartTags[ clientId ] ||
			sanitizeChartTag( chartDocument.content.title, 'chart' );

		if ( nextTag !== attributes.chartTag ) {
			if ( currentChartTag && nextTag !== currentChartTag ) {
				setChartTagFeedback(
					sprintf(
						/* translators: %s: replacement chart tag. */
						__(
							'That chart tag was already in use. This chart now uses “%s”.',
							'chartquill'
						),
						nextTag
					)
				);
			}
			setAttributes( { chartTag: nextTag } );
		}
	}, [
		attributes.chartTag,
		chartDocument.content.title,
		clientId,
		currentChartTag,
		resolvedChartTags,
		setAttributes,
	] );
	const blockProps = useBlockProps();

	useEffect( () => subscribeRecipeModeExtensions( setExtensionVersion ), [] );
	useEffect(
		() => subscribeChartSubtypes( setChartSubtypeRegistryVersion ),
		[]
	);
	useEffect( () => {
		const subtypeId = attributes.chartSetupSubtype;

		if ( ! subtypeId ) {
			return;
		}

		const subtype = getChartSubtype( subtypeId );

		if ( ! subtype?.available || ! subtype.createDocument ) {
			return;
		}

		setAttributes( {
			chartDocument: subtype.createDocument(),
			chartSetupFamily: '',
			chartSetupSubtype: '',
			chartTag: '',
		} );
	}, [
		attributes.chartSetupSubtype,
		chartSubtypeRegistryVersion,
		setAttributes,
	] );
	useEffect(
		() =>
			subscribePresentationExtensions( setPresentationExtensionVersion ),
		[]
	);

	useEffect( () => {
		setDataDraft( ( current ) =>
			syncDataDraft(
				current,
				chartDocumentToDelimitedText( chartDocument ),
				dataSignature
			)
		);
	}, [ chartDocument, dataSignature ] );

	useEffect( () => {
		if ( ! currentChartTag ) {
			return;
		}

		linkedDataTables.forEach( ( block ) => {
			if (
				! isChartDocumentSnapshotCurrent(
					chartDocument,
					block.attributes?.chartDocumentSnapshot
				)
			) {
				updateBlockAttributes( block.clientId, {
					chartDocumentSnapshot: chartDocument,
				} );
			}
		} );
	}, [
		chartDocument,
		currentChartTag,
		linkedDataTables,
		updateBlockAttributes,
	] );

	useEffect( () => {
		if ( ! dataDraft.dirty ) {
			setDataError( '' );
		}
	}, [ dataDraft.dirty, dataDraft.sourceSignature ] );

	const updateDocument = ( changes ) => {
		setAttributes( {
			chartDocument: normalizeChartDocument( {
				...chartDocument,
				...changes,
			} ),
		} );
	};

	const updateSection = ( section, changes ) => {
		updateDocument( {
			[ section ]: {
				...chartDocument[ section ],
				...changes,
			},
		} );
	};

	const updateRecipeOptions = ( changes ) => {
		updateDocument( {
			recipe: {
				...chartDocument.recipe,
				options: {
					...chartDocument.recipe.options,
					...changes,
				},
			},
		} );
	};

	const updateChartTag = ( value ) => {
		const resolution = resolveRequestedChartTag(
			value,
			currentChartTag || chartDocument.content.title || 'chart',
			usedChartTags
		);
		const previousTag = currentChartTag;

		if ( resolution.reason === 'duplicate' ) {
			setChartTagFeedback(
				sprintf(
					/* translators: %s: unique chart tag. */
					__(
						'That tag is already connected to another chart. Use the safe replacement “%s”.',
						'chartquill'
					),
					resolution.chartTag
				)
			);
		} else if ( resolution.reason === 'normalized' ) {
			setChartTagFeedback(
				sprintf(
					/* translators: %s: normalized chart tag. */
					__(
						'Chart tags use lowercase letters, numbers, and hyphens. Saved as “%s”.',
						'chartquill'
					),
					resolution.chartTag
				)
			);
		} else {
			setChartTagFeedback( '' );
		}

		setAttributes( { chartTag: resolution.chartTag } );

		if ( previousTag && previousTag !== resolution.chartTag ) {
			allBlocks
				.filter(
					( block ) =>
						block.name === 'chartquill/data-table' &&
						block.attributes?.chartTag === previousTag
				)
				.forEach( ( block ) =>
					updateBlockAttributes( block.clientId, {
						chartTag: resolution.chartTag,
						chartDocumentSnapshot: chartDocument,
					} )
				);
		}
	};

	const insertLinkedDataTable = () => {
		const chartTag =
			currentChartTag ||
			resolvedChartTags[ clientId ] ||
			sanitizeChartTag( chartDocument.content.title, 'chart' );
		const dataTable = createBlock(
			'chartquill/data-table',
			createLinkedDataTableAttributes( chartDocument, chartTag )
		);
		const insertionIndex =
			Number.isInteger( blockIndex ) && blockIndex >= 0
				? blockIndex + 1
				: undefined;

		insertBlocks( [ dataTable ], insertionIndex, rootClientId, true );
		setAttributes( {
			chartTag,
		} );
		selectBlock( dataTable.clientId );
	};
	const updateFamily = ( recipeId ) => {
		let nextDocument = switchChartFamily( chartDocument, recipeId );

		if ( recipeId === 'scatter' ) {
			const numericColumns = nextDocument.data.columns.filter(
				( column ) => column.type === 'number'
			);
			const y = numericColumns.some(
				( column ) => column.id === nextDocument.encoding.y
			)
				? nextDocument.encoding.y
				: numericColumns[ 0 ]?.id;
			const x = numericColumns.find( ( column ) => column.id !== y )?.id;

			if ( x && y ) {
				nextDocument = normalizeChartDocument( {
					...nextDocument,
					encoding: {
						...nextDocument.encoding,
						x,
						y,
					},
				} );
			}
		}

		if ( recipeId === 'histogram' ) {
			const x = nextDocument.data.columns.find(
				( column ) => column.type === 'number'
			)?.id;

			if ( x ) {
				nextDocument = normalizeChartDocument( {
					...nextDocument,
					encoding: {
						...nextDocument.encoding,
						x,
						y: x,
					},
				} );
			}
		}

		if ( recipeId === 'heatmap' ) {
			const x = nextDocument.data.columns[ 0 ]?.id;
			const y = nextDocument.data.columns.find(
				( column ) => column.id !== x && column.type !== 'number'
			)?.id;
			const color = nextDocument.data.columns.find(
				( column ) => column.type === 'number'
			)?.id;

			if ( x && y && color ) {
				nextDocument = normalizeChartDocument( {
					...nextDocument,
					encoding: {
						...nextDocument.encoding,
						x,
						y,
						color,
					},
				} );
			}
		}

		setAttributes( {
			chartDocument: nextDocument,
			chartSetupFamily: '',
		} );
	};

	const selectInitialSubtype = ( subtype ) => {
		if ( ! subtype?.available || ! subtype.createDocument ) {
			return;
		}

		setAttributes( {
			chartDocument: subtype.createDocument(),
			chartSetupFamily: '',
			chartTag: '',
		} );
	};

	const updateSubtype = ( subtypeId ) => {
		const subtype = getChartSubtype( subtypeId );

		if ( ! subtype?.available ) {
			return;
		}

		setAttributes( {
			chartDocument: switchChartSubtype( chartDocument, subtype ),
			chartSetupFamily: '',
		} );
	};

	const applyData = ( allowExternalOverwrite = false ) => {
		if ( dataDraft.hasExternalChange && ! allowExternalOverwrite ) {
			return false;
		}

		try {
			const prepared = prepareChartDocumentFromDelimitedText(
				dataDraft.text,
				chartDocument
			);

			if ( ! prepared.valid ) {
				setDataError(
					getValidationMessage( prepared.errors, chartDocument )
				);
				return false;
			}

			const committedDocument = commitChartData(
				chartDocument,
				prepared.document
			);
			const committedText =
				chartDocumentToDelimitedText( committedDocument );
			const committedSignature = JSON.stringify( committedDocument.data );

			if (
				chartDocument.content.isSample &&
				! committedDocument.content.isSample
			) {
				setReviewNarrative(
					Boolean(
						committedDocument.content.summary ||
							committedDocument.content.source
					)
				);
			}
			setAttributes( { chartDocument: committedDocument } );
			setDataDraft(
				commitDataDraft( committedText, committedSignature )
			);
			setDataError( '' );
			return true;
		} catch ( error ) {
			setDataError( getDataErrorMessage( error ) );
			return false;
		}
	};

	const discardDraft = () => {
		setDataDraft( ( current ) => discardDataDraft( current ) );
		setDataError( '' );
	};

	const columnOptions = chartDocument.data.columns.map( ( column ) => ( {
		label: column.label,
		value: column.id,
	} ) );
	const recipeId = chartDocument.recipe.id;
	const recipeVersion = chartDocument.recipe.version;
	const mode = chartDocument.recipe.options.mode;
	const compact = isCompactChartDocument( chartDocument );
	const modeMetadata = getRecipeModeExtension(
		chartDocument.recipe.id,
		chartDocument.recipe.version,
		mode
	)?.metadata;
	const chartFamilies = getChartFamilies();
	const chartSubtypes = getChartSubtypes( recipeId );
	const activeSubtype = getChartSubtypeForDocument( chartDocument );
	const setupFamily = getChartFamilyDefinition(
		attributes.chartSetupFamily
	)?.id;
	const numericColumnOptions = chartDocument.data.columns
		.filter( ( column ) => column.type === 'number' )
		.map( ( column ) => ( {
			label: column.label,
			value: column.id,
		} ) );
	const xColumnOptions = [ 'scatter', 'histogram' ].includes( recipeId )
		? numericColumnOptions
		: columnOptions;
	let valueColumnOptions = numericColumnOptions;

	if ( recipeId === 'heatmap' ) {
		valueColumnOptions = columnOptions.filter(
			( option ) => option.value !== chartDocument.encoding.x
		);
	} else if ( recipeId === 'scatter' ) {
		valueColumnOptions = numericColumnOptions.filter(
			( option ) => option.value !== chartDocument.encoding.x
		);
	}
	const seriesIsRequired = isSeriesRequired( chartDocument );
	const seriesIsSupported = supportsSeries( chartDocument );
	const seriesColumnOptions = [
		{
			label: seriesIsRequired
				? __( 'Choose a column', 'chartquill' )
				: __( 'No series', 'chartquill' ),
			value: '',
		},
		...chartDocument.data.columns
			.filter(
				( column ) =>
					column.id !== chartDocument.encoding.x &&
					column.id !== chartDocument.encoding.y
			)
			.map( ( column ) => ( {
				label: column.label,
				value: column.id,
			} ) ),
	];
	const content = chartDocument.content;
	const formatting = chartDocument.formatting;
	const scales = chartDocument.scales;
	const transforms = chartDocument.transforms;
	const presentation = chartDocument.presentation;
	const appearance = chartDocument.appearance;
	const seriesColors = usesSeriesColors( chartDocument );
	const premiumModeUnavailable =
		isPremiumChartMode( recipeId, mode ) &&
		! isChartModeAvailable( recipeId, mode, recipeVersion );
	const freeFallbackMode = getFreeFallbackMode(
		recipeId,
		chartDocument.recipe.options.mode
	);
	const validationMessage = getValidationMessage(
		validation.errors,
		chartDocument
	);
	const isSampleChart = isSampleChartDocument( chartDocument );
	let valueLabel = __( 'Show value labels', 'chartquill' );
	let xColumnLabel = __( 'Category column', 'chartquill' );
	let valueColumnLabel = __( 'Value column', 'chartquill' );

	if ( recipeId === 'pie' ) {
		valueLabel = __( 'Show slice labels', 'chartquill' );
	} else if ( recipeId === 'bar' && mode === 'stacked' ) {
		valueLabel = __( 'Show stack totals', 'chartquill' );
	}

	if ( recipeId === 'scatter' ) {
		xColumnLabel = __( 'X-axis column', 'chartquill' );
	} else if ( recipeId === 'line' ) {
		xColumnLabel = __( 'Horizontal-axis column', 'chartquill' );
	} else if ( recipeId === 'histogram' ) {
		xColumnLabel = __( 'Numeric value column', 'chartquill' );
	} else if ( recipeId === 'heatmap' && mode === 'calendar' ) {
		xColumnLabel = __( 'Date column', 'chartquill' );
	} else if ( recipeId === 'heatmap' ) {
		xColumnLabel = __( 'Column category', 'chartquill' );
		valueColumnLabel = __( 'Row category', 'chartquill' );
	}

	if (
		shouldShowUnsupportedDocumentNotice(
			isSupported,
			premiumModeUnavailable
		)
	) {
		return (
			<div { ...blockProps }>
				<Notice status="error" isDismissible={ false }>
					{ validationMessage }
				</Notice>
			</div>
		);
	}

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Data', 'chartquill' ) }>
					<InspectorSection
						isFirst
						title={ __( 'Chart', 'chartquill' ) }
					>
						<SelectControl
							label={ __( 'Chart type', 'chartquill' ) }
							value={ recipeId }
							options={ chartFamilies.map( ( family ) => ( {
								label: family.title,
								value: family.id,
							} ) ) }
							onChange={ updateFamily }
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						{ premiumModeUnavailable && (
							<Notice status="warning" isDismissible={ false }>
								<p>
									{ __(
										'This Pro chart mode is unavailable. Its data and settings are preserved, but the chart cannot be rendered until Pro is active or you explicitly convert it.',
										'chartquill'
									) }
								</p>
								{ freeFallbackMode && (
									<Button
										variant="secondary"
										onClick={ () =>
											setAttributes( {
												chartDocument:
													convertPremiumModeToFree(
														chartDocument
													),
											} )
										}
										__next40pxDefaultSize
									>
										{ __(
											'Convert to free chart',
											'chartquill'
										) }
									</Button>
								) }
							</Notice>
						) }
						<SelectControl
							label={ __( 'Chart style', 'chartquill' ) }
							help={ __(
								'Switch styles without creating a different block. Compatible data and settings are preserved.',
								'chartquill'
							) }
							value={ activeSubtype?.id || '' }
							options={ chartSubtypes.map( ( subtype ) => ( {
								label: subtype.premium
									? sprintf(
											/* translators: %s: premium chart style name. */
											__( '%s (Pro)', 'chartquill' ),
											subtype.title
									  )
									: subtype.title,
								value: subtype.id,
								disabled: ! subtype.available,
							} ) ) }
							onChange={ updateSubtype }
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
					</InspectorSection>
					<InspectorSection title={ __( 'Dataset', 'chartquill' ) }>
						{ reviewNarrative && (
							<Notice
								status="info"
								onRemove={ () => setReviewNarrative( false ) }
							>
								{ __(
									'Check the summary and source in the Content panel before publishing your new data.',
									'chartquill'
								) }
							</Notice>
						) }
						<div className="chartquill-chart__data-actions">
							<Button
								variant="secondary"
								onClick={ () => {
									setDataError( '' );
									setIsGridOpen( true );
								} }
							>
								{ __( 'Edit chart data', 'chartquill' ) }
							</Button>
						</div>
						<p className="components-base-control__help">
							{ sprintf(
								/* translators: 1: data row count, 2: column count. */
								_n(
									'%1$d data row, %2$d columns. Open the editor to enter, paste, or import CSV/TSV data.',
									'%1$d data rows, %2$d columns. Open the editor to enter, paste, or import CSV/TSV data.',
									chartDocument.data.rows.length,
									'chartquill'
								),
								chartDocument.data.rows.length,
								chartDocument.data.columns.length
							) }
						</p>
					</InspectorSection>
					<InspectorSection
						title={ __( 'Field mapping', 'chartquill' ) }
					>
						<SelectControl
							label={ xColumnLabel }
							value={ chartDocument.encoding.x }
							options={ xColumnOptions }
							onChange={ ( x ) => {
								const changes = { x };

								if (
									recipeId === 'scatter' &&
									x === chartDocument.encoding.y
								) {
									changes.y = numericColumnOptions.find(
										( option ) => option.value !== x
									)?.value;
								}

								if ( recipeId === 'histogram' ) {
									changes.y = x;
								}
								if (
									recipeId === 'heatmap' &&
									mode !== 'calendar' &&
									x === chartDocument.encoding.y
								) {
									changes.y = columnOptions.find(
										( option ) => option.value !== x
									)?.value;
								}

								updateSection( 'encoding', changes );
							} }
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						{ recipeId !== 'histogram' &&
							! (
								recipeId === 'heatmap' && mode === 'calendar'
							) && (
								<SelectControl
									label={ valueColumnLabel }
									value={ chartDocument.encoding.y }
									options={ valueColumnOptions }
									onChange={ ( y ) =>
										updateSection( 'encoding', { y } )
									}
									disabled={ valueColumnOptions.length === 0 }
									__next40pxDefaultSize
									__nextHasNoMarginBottom
								/>
							) }
						{ recipeId === 'heatmap' && (
							<SelectControl
								label={ __( 'Color value', 'chartquill' ) }
								value={ chartDocument.encoding.color || '' }
								options={ numericColumnOptions }
								onChange={ ( color ) =>
									updateSection( 'encoding', { color } )
								}
								disabled={ numericColumnOptions.length === 0 }
								__next40pxDefaultSize
								__nextHasNoMarginBottom
							/>
						) }
						{ seriesIsSupported && (
							<SelectControl
								label={ __( 'Series column', 'chartquill' ) }
								help={
									seriesIsRequired
										? __(
												'Each distinct value becomes a required series in the legend.',
												'chartquill'
										  )
										: __(
												'Optionally split the chart into multiple series.',
												'chartquill'
										  )
								}
								value={ chartDocument.encoding.series || '' }
								options={ seriesColumnOptions }
								onChange={ ( series ) =>
									updateSection( 'encoding', {
										series: series || null,
									} )
								}
								disabled={ seriesColumnOptions.length === 1 }
								__next40pxDefaultSize
								__nextHasNoMarginBottom
							/>
						) }
					</InspectorSection>
					<EditorControlExtensions
						group="data"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					{ validationMessage && (
						<Notice status="warning" isDismissible={ false }>
							{ validationMessage }
						</Notice>
					) }
				</PanelBody>
				<PanelBody
					title={ __( 'Content', 'chartquill' ) }
					initialOpen={ false }
				>
					<InspectorSection
						isFirst
						title={ __( 'Editorial context', 'chartquill' ) }
					>
						<TextControl
							label={ __( 'Title', 'chartquill' ) }
							value={ content.title }
							onChange={ ( title ) =>
								updateSection( 'content', { title } )
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						<TextareaControl
							label={ __( 'Accessible summary', 'chartquill' ) }
							help={ __(
								'Describe the main takeaway rather than repeating every value.',
								'chartquill'
							) }
							value={ content.summary }
							onChange={ ( summary ) =>
								updateSection( 'content', { summary } )
							}
						/>
						<TextControl
							label={ __( 'Source', 'chartquill' ) }
							value={ content.source }
							onChange={ ( source ) =>
								updateSection( 'content', { source } )
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						<TextControl
							label={ __( 'Unit', 'chartquill' ) }
							value={ content.unit }
							onChange={ ( unit ) =>
								updateSection( 'content', { unit } )
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
					</InspectorSection>
				</PanelBody>
				<PanelBody
					title={ __( 'Appearance', 'chartquill' ) }
					initialOpen={ false }
				>
					<InspectorSection
						isFirst
						title={ __( 'Value formatting', 'chartquill' ) }
					>
						<SelectControl
							label={ __( 'Value format', 'chartquill' ) }
							value={ formatting.valueStyle }
							options={ [
								{
									label: __( 'Number', 'chartquill' ),
									value: 'number',
								},
								{
									label: __( 'Compact number', 'chartquill' ),
									value: 'compact',
								},
								{
									label: __( 'Currency', 'chartquill' ),
									value: 'currency',
								},
								{
									label: __( 'Percent', 'chartquill' ),
									value: 'percent',
								},
							] }
							onChange={ ( valueStyle ) =>
								updateSection( 'formatting', { valueStyle } )
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						{ formatting.valueStyle === 'currency' && (
							<TextControl
								label={ __( 'Currency code', 'chartquill' ) }
								help={ __(
									'Use a three-letter code such as USD, GBP, or EUR.',
									'chartquill'
								) }
								value={ formatting.currency }
								onChange={ ( currency ) =>
									updateSection( 'formatting', { currency } )
								}
								__next40pxDefaultSize
								__nextHasNoMarginBottom
							/>
						) }
						<SelectControl
							label={ __( 'Decimal places', 'chartquill' ) }
							value={ String( formatting.decimalPlaces ) }
							options={ [
								{
									label: __( 'Automatic', 'chartquill' ),
									value: 'auto',
								},
								{ label: '0', value: '0' },
								{ label: '1', value: '1' },
								{ label: '2', value: '2' },
								{ label: '3', value: '3' },
								{ label: '4', value: '4' },
							] }
							onChange={ ( decimalPlaces ) =>
								updateSection( 'formatting', {
									decimalPlaces:
										decimalPlaces === 'auto'
											? 'auto'
											: Number( decimalPlaces ),
								} )
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						{ chartDocument.data.columns.some(
							( column ) => column.type === 'date'
						) && (
							<SelectControl
								label={ __( 'Date format', 'chartquill' ) }
								value={ formatting.dateStyle }
								options={ [
									{
										label: __( 'Short', 'chartquill' ),
										value: 'short',
									},
									{
										label: __( 'Medium', 'chartquill' ),
										value: 'medium',
									},
									{
										label: __( 'Long', 'chartquill' ),
										value: 'long',
									},
								] }
								onChange={ ( dateStyle ) =>
									updateSection( 'formatting', { dateStyle } )
								}
								__next40pxDefaultSize
								__nextHasNoMarginBottom
							/>
						) }
					</InspectorSection>
					<InspectorSection title={ __( 'Layout', 'chartquill' ) }>
						{ compact && (
							<p>
								{ __(
									'Compact charts omit axes and a grid. Explain the measure, period and scale in the summary, and add a linked data table when readers need the full values without JavaScript.',
									'chartquill'
								) }
							</p>
						) }
						<SelectControl
							label={ __( 'Chart height', 'chartquill' ) }
							value={ presentation.height }
							options={ [
								{
									label: __( 'Automatic', 'chartquill' ),
									value: 'auto',
								},
								{
									label: __( 'Compact', 'chartquill' ),
									value: 'compact',
								},
								{
									label: __( 'Medium', 'chartquill' ),
									value: 'medium',
								},
								{
									label: __( 'Tall', 'chartquill' ),
									value: 'tall',
								},
							] }
							onChange={ ( height ) =>
								updateSection( 'presentation', { height } )
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						{ seriesColors && ! compact && (
							<SelectControl
								label={ __( 'Legend position', 'chartquill' ) }
								value={ presentation.legendPosition }
								options={ [
									{
										label: __( 'Top', 'chartquill' ),
										value: 'top',
									},
									{
										label: __( 'Bottom', 'chartquill' ),
										value: 'bottom',
									},
									{
										label: __( 'Hidden', 'chartquill' ),
										value: 'hidden',
									},
								] }
								onChange={ ( legendPosition ) =>
									updateSection( 'presentation', {
										legendPosition,
									} )
								}
								__next40pxDefaultSize
								__nextHasNoMarginBottom
							/>
						) }
					</InspectorSection>
					<InspectorSection title={ __( 'Marks', 'chartquill' ) }>
						{ recipeId === 'bar' &&
							! [
								'dot',
								'lollipop',
								'bullet',
								'sparkline-bullet',
								'sparkline-progress',
								'dumbbell',
							].includes( mode ) && (
								<>
									<SelectControl
										label={ __(
											'Bar spacing',
											'chartquill'
										) }
										value={ presentation.barGap }
										options={ [
											{
												label: __(
													'Compact',
													'chartquill'
												),
												value: 'compact',
											},
											{
												label: __(
													'Normal',
													'chartquill'
												),
												value: 'normal',
											},
											{
												label: __(
													'Wide',
													'chartquill'
												),
												value: 'wide',
											},
										] }
										onChange={ ( barGap ) =>
											updateSection( 'presentation', {
												barGap,
											} )
										}
										__next40pxDefaultSize
										__nextHasNoMarginBottom
									/>
									<SelectControl
										label={ __(
											'Bar corners',
											'chartquill'
										) }
										value={ presentation.barRadius }
										options={ [
											{
												label: __(
													'Square',
													'chartquill'
												),
												value: 'none',
											},
											{
												label: __(
													'Subtle',
													'chartquill'
												),
												value: 'subtle',
											},
											{
												label: __(
													'Rounded',
													'chartquill'
												),
												value: 'rounded',
											},
										] }
										onChange={ ( barRadius ) =>
											updateSection( 'presentation', {
												barRadius,
											} )
										}
										__next40pxDefaultSize
										__nextHasNoMarginBottom
									/>
								</>
							) }
						{ recipeId === 'line' &&
							( [ 'line', 'sparkline' ].includes( mode ) ||
								modeMetadata?.supportsLineAppearance ) && (
								<>
									<SelectControl
										label={ __(
											'Line shape',
											'chartquill'
										) }
										value={ presentation.lineCurve }
										options={ [
											{
												label: __(
													'Linear',
													'chartquill'
												),
												value: 'linear',
											},
											{
												label: __(
													'Step',
													'chartquill'
												),
												value: 'step',
											},
											{
												label: __(
													'Smooth',
													'chartquill'
												),
												value: 'monotone-x',
											},
										] }
										onChange={ ( lineCurve ) =>
											updateSection( 'presentation', {
												lineCurve,
											} )
										}
										__next40pxDefaultSize
										__nextHasNoMarginBottom
									/>
									<SelectControl
										label={ __(
											'Line weight',
											'chartquill'
										) }
										value={ presentation.lineWidth }
										options={ [
											{
												label: __(
													'Thin',
													'chartquill'
												),
												value: 'thin',
											},
											{
												label: __(
													'Regular',
													'chartquill'
												),
												value: 'regular',
											},
											{
												label: __(
													'Bold',
													'chartquill'
												),
												value: 'bold',
											},
										] }
										onChange={ ( lineWidth ) =>
											updateSection( 'presentation', {
												lineWidth,
											} )
										}
										__next40pxDefaultSize
										__nextHasNoMarginBottom
									/>
								</>
							) }
						{ ( [ 'line', 'scatter' ].includes( recipeId ) ||
							modeMetadata?.supportsPointAppearance ||
							( recipeId === 'bar' &&
								[ 'dot', 'lollipop' ].includes( mode ) ) ) && (
							<SelectControl
								label={ __( 'Point size', 'chartquill' ) }
								value={ presentation.pointSize }
								options={ [
									{
										label: __( 'Small', 'chartquill' ),
										value: 'small',
									},
									{
										label: __( 'Medium', 'chartquill' ),
										value: 'medium',
									},
									{
										label: __( 'Large', 'chartquill' ),
										value: 'large',
									},
								] }
								onChange={ ( pointSize ) =>
									updateSection( 'presentation', {
										pointSize,
									} )
								}
								__next40pxDefaultSize
								__nextHasNoMarginBottom
							/>
						) }
						{ recipeId === 'line' && (
							<ToggleControl
								label={ __( 'Show points', 'chartquill' ) }
								checked={
									chartDocument.recipe.options.showPoints !==
									false
								}
								onChange={ ( showPoints ) =>
									updateRecipeOptions( { showPoints } )
								}
								__nextHasNoMarginBottom
							/>
						) }
						{ ! [ 'pie', 'heatmap' ].includes( recipeId ) &&
							! compact && (
								<ToggleControl
									label={ __(
										'Show chart grid',
										'chartquill'
									) }
									checked={ presentation.showGrid }
									onChange={ ( showGrid ) =>
										updateSection( 'presentation', {
											showGrid,
										} )
									}
									__nextHasNoMarginBottom
								/>
							) }
						{ ! [ 'histogram', 'heatmap' ].includes( recipeId ) &&
							! compact && (
								<ToggleControl
									label={ valueLabel }
									checked={ presentation.showValues }
									onChange={ ( showValues ) =>
										updateSection( 'presentation', {
											showValues,
										} )
									}
									__nextHasNoMarginBottom
								/>
							) }
						{ recipeId === 'pie' &&
							mode === 'pie' &&
							presentation.showValues && (
								<SelectControl
									label={ __( 'Slice label', 'chartquill' ) }
									value={ presentation.pieLabelStyle }
									options={ [
										{
											label: __(
												'Percentage',
												'chartquill'
											),
											value: 'percentage',
										},
										{
											label: __(
												'Formatted value',
												'chartquill'
											),
											value: 'value',
										},
									] }
									onChange={ ( pieLabelStyle ) =>
										updateSection( 'presentation', {
											pieLabelStyle,
										} )
									}
									__next40pxDefaultSize
									__nextHasNoMarginBottom
								/>
							) }
					</InspectorSection>
					<InspectorSection title={ __( 'Colours', 'chartquill' ) }>
						{ seriesColors && (
							<Notice status="info" isDismissible={ false }>
								{ __(
									'This chart uses an automatic color-vision-friendly series palette and a text legend.',
									'chartquill'
								) }
							</Notice>
						) }
						{ ! seriesColors && recipeId === 'heatmap' && (
							<Notice status="info" isDismissible={ false }>
								{ __(
									'Color intensity represents the selected numeric value.',
									'chartquill'
								) }
							</Notice>
						) }
						{ ! seriesColors && recipeId !== 'heatmap' && (
							<ColorPaletteControl
								label={ __( 'Chart color', 'chartquill' ) }
								help={ __(
									'Applies one accent color to the chart. Clear it to inherit the block text color.',
									'chartquill'
								) }
								value={ appearance.color }
								onChange={ ( color ) =>
									updateSection( 'appearance', {
										color: color || null,
									} )
								}
								enableAlpha={ false }
							/>
						) }
					</InspectorSection>
					<EditorControlExtensions
						group="appearance"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
				</PanelBody>
				{ ( ! compact || getEditorControlExtensions().length > 0 ) && (
					<PanelBody
						title={ __( 'Analysis', 'chartquill' ) }
						initialOpen={ false }
					>
						{ ! compact && (
							<InspectorSection
								isFirst
								title={ __( 'Axes and order', 'chartquill' ) }
							>
								{ recipeId !== 'pie' && ! compact && (
									<>
										<SelectControl
											label={ __(
												'Horizontal-axis ticks',
												'chartquill'
											) }
											value={ scales.x.tickDensity }
											options={ [
												{
													label: __(
														'Automatic',
														'chartquill'
													),
													value: 'auto',
												},
												{
													label: __(
														'Sparse',
														'chartquill'
													),
													value: 'sparse',
												},
												{
													label: __(
														'Dense',
														'chartquill'
													),
													value: 'dense',
												},
											] }
											onChange={ ( tickDensity ) =>
												updateSection( 'scales', {
													x: {
														...scales.x,
														tickDensity,
													},
												} )
											}
											__next40pxDefaultSize
											__nextHasNoMarginBottom
										/>
										<SelectControl
											label={ __(
												'Vertical-axis ticks',
												'chartquill'
											) }
											value={ scales.y.tickDensity }
											options={ [
												{
													label: __(
														'Automatic',
														'chartquill'
													),
													value: 'auto',
												},
												{
													label: __(
														'Sparse',
														'chartquill'
													),
													value: 'sparse',
												},
												{
													label: __(
														'Dense',
														'chartquill'
													),
													value: 'dense',
												},
											] }
											onChange={ ( tickDensity ) =>
												updateSection( 'scales', {
													y: {
														...scales.y,
														tickDensity,
													},
												} )
											}
											__next40pxDefaultSize
											__nextHasNoMarginBottom
										/>
									</>
								) }
								{ [ 'bar', 'pie' ].includes( recipeId ) && (
									<SelectControl
										label={ __(
											'Category order',
											'chartquill'
										) }
										value={ transforms.categoryOrder }
										options={ [
											{
												label: __(
													'Original data order',
													'chartquill'
												),
												value: 'original',
											},
											{
												label: __(
													'Alphabetical',
													'chartquill'
												),
												value: 'alphabetical',
											},
											{
												label: __(
													'Value: low to high',
													'chartquill'
												),
												value: 'value-ascending',
											},
											{
												label: __(
													'Value: high to low',
													'chartquill'
												),
												value: 'value-descending',
											},
										] }
										onChange={ ( categoryOrder ) =>
											updateSection( 'transforms', {
												categoryOrder,
											} )
										}
										__next40pxDefaultSize
										__nextHasNoMarginBottom
									/>
								) }
							</InspectorSection>
						) }
						<EditorControlExtensions
							group="analysis"
							attributes={ attributes }
							setAttributes={ setAttributes }
						/>
					</PanelBody>
				) }
				<PanelBody
					title={ __( 'Connections', 'chartquill' ) }
					initialOpen={ false }
				>
					<InspectorSection
						isFirst
						title={ __( 'Chart reference', 'chartquill' ) }
					>
						<TextControl
							label={ __( 'Chart tag', 'chartquill' ) }
							help={ __(
								'Use this readable post reference to connect data tables. ChartQuill keeps it unique automatically.',
								'chartquill'
							) }
							value={ currentChartTag }
							onChange={ updateChartTag }
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
						{ chartTagFeedback && (
							<Notice status="info" isDismissible={ false }>
								{ chartTagFeedback }
							</Notice>
						) }
					</InspectorSection>
					<InspectorSection
						title={ __( 'Linked tables', 'chartquill' ) }
					>
						{ linkedDataTables.length > 0 && (
							<Notice status="success" isDismissible={ false }>
								{ sprintf(
									/* translators: %d: number of linked data-table blocks. */
									_n(
										'%d linked data table is synchronized with this chart.',
										'%d linked data tables are synchronized with this chart.',
										linkedDataTables.length,
										'chartquill'
									),
									linkedDataTables.length
								) }
							</Notice>
						) }
						<Button
							variant="secondary"
							onClick={ insertLinkedDataTable }
							disabled={ ! currentChartTag }
						>
							{ linkedDataTables.length > 0
								? __(
										'Insert another linked data table',
										'chartquill'
								  )
								: __(
										'Insert linked data table',
										'chartquill'
								  ) }
						</Button>
						<p className="components-base-control__help">
							{ __(
								'Adds a movable synchronized table after this chart.',
								'chartquill'
							) }
						</p>
					</InspectorSection>
					<EditorControlExtensions
						group="advanced"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
				</PanelBody>
			</InspectorControls>
			{ isGridOpen && (
				<DataGridEditor
					dirty={ dataDraft.dirty }
					error={ dataError }
					hasExternalChange={ dataDraft.hasExternalChange }
					text={ dataDraft.text }
					onApply={ ( allowExternalOverwrite ) => {
						if ( applyData( allowExternalOverwrite ) ) {
							setIsGridOpen( false );
						}
					} }
					onCancel={ () => {
						discardDraft();
						setIsGridOpen( false );
					} }
					onChange={ ( text ) => {
						setDataDraft( ( current ) =>
							editDataDraft( current, text )
						);
						setDataError( '' );
					} }
					onLoadUpdated={ discardDraft }
				/>
			) }

			<div { ...blockProps }>
				{ setupFamily ? (
					<ChartSubtypePicker
						familyId={ setupFamily }
						onSelect={ selectInitialSubtype }
					/>
				) : (
					<>
						{ isSampleChart && (
							<div
								className="chartquill-chart__setup"
								role="status"
							>
								<strong>
									{ __(
										'Start with your data',
										'chartquill'
									) }
								</strong>
								<p>
									{ __(
										'This chart uses sample content. In the block settings, replace the chart data, choose Apply data, then update the title and summary.',
										'chartquill'
									) }
								</p>
							</div>
						) }
						<figure className="chartquill-chart__canvas">
							<figcaption className="chartquill-chart__header">
								<span className="chartquill-chart__title">
									{ content.title ||
										__( 'Untitled chart', 'chartquill' ) }
								</span>
								{ content.summary && (
									<p className="chartquill-chart__summary">
										{ content.summary }
									</p>
								) }
							</figcaption>
							{ validation.valid ? (
								<ChartPreview
									chartDocument={ chartDocument }
									fallbackAriaLabel={ __(
										'Chart',
										'chartquill'
									) }
									extensionVersion={
										extensionVersion +
										presentationExtensionVersion
									}
								/>
							) : (
								<p className="chartquill-chart__empty">
									{ validationMessage }
								</p>
							) }
							{ content.source && (
								<p className="chartquill-chart__source">
									{ __( 'Source:', 'chartquill' ) }{ ' ' }
									{ content.source }
								</p>
							) }
						</figure>
					</>
				) }
			</div>
		</>
	);
}

export default function Edit( props ) {
	const isPreviewMode = useSelect(
		( select ) =>
			Boolean(
				select( blockEditorStore )?.getSettings?.()?.isPreviewMode
			),
		[]
	);

	return isPreviewMode ? (
		<InserterChartPreview attributes={ props.attributes } />
	) : (
		<ChartEditor { ...props } />
	);
}
