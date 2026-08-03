import {
	isSupportedChartDocument,
	normalizeChartDocument,
} from './chart-document';
import { flattenBlocks, sanitizeChartTag } from './chart-tag';

export function getLinkedDataTableBlocks( blocks = [], chartTag = '' ) {
	const normalizedTag = sanitizeChartTag( chartTag );

	if ( ! normalizedTag ) {
		return [];
	}

	return flattenBlocks( blocks ).filter(
		( block ) =>
			block.name === 'chartquill/data-table' &&
			sanitizeChartTag( block.attributes?.chartTag ) === normalizedTag
	);
}

export function createLinkedDataTableAttributes( chartDocument, chartTag ) {
	const document = normalizeChartDocument( chartDocument );

	return {
		chartTag: sanitizeChartTag( chartTag, 'chart' ),
		chartDocumentSnapshot: document,
		caption: '',
		presentation: {
			schemaVersion: 1,
			showCaption: true,
			density: 'comfortable',
		},
	};
}

export function isChartDocumentSnapshotCurrent(
	chartDocument,
	chartDocumentSnapshot
) {
	if ( ! isSupportedChartDocument( chartDocumentSnapshot ) ) {
		return false;
	}

	return (
		JSON.stringify( normalizeChartDocument( chartDocument ) ) ===
		JSON.stringify( normalizeChartDocument( chartDocumentSnapshot ) )
	);
}
