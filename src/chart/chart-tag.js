export const CHART_TAG_MAX_LENGTH = 64;

export function sanitizeChartTag( value, fallback = '' ) {
	const normalized = String( value ?? '' )
		.normalize( 'NFKD' )
		.replace( /[\u0300-\u036f]/g, '' )
		.toLowerCase()
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' )
		.slice( 0, CHART_TAG_MAX_LENGTH )
		.replace( /-+$/g, '' );

	return normalized || fallback;
}

export function isValidChartTag( value ) {
	return (
		typeof value === 'string' &&
		value.length > 0 &&
		value.length <= CHART_TAG_MAX_LENGTH &&
		/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test( value )
	);
}

export function createUniqueChartTag( seed, usedTags = [] ) {
	const used = new Set(
		usedTags.map( ( tag ) => sanitizeChartTag( tag ) ).filter( Boolean )
	);
	const base = sanitizeChartTag( seed, 'chart' );

	if ( ! used.has( base ) ) {
		return base;
	}

	let suffix = 2;
	while ( true ) {
		const suffixText = '-' + suffix;
		const candidate =
			base.slice( 0, CHART_TAG_MAX_LENGTH - suffixText.length ) +
			suffixText;

		if ( ! used.has( candidate ) ) {
			return candidate;
		}

		suffix++;
	}
}

export function resolveRequestedChartTag( value, fallback, usedTags = [] ) {
	const normalized = sanitizeChartTag( value, fallback );
	const chartTag = createUniqueChartTag( normalized, usedTags );
	let reason = null;

	if ( chartTag !== normalized ) {
		reason = 'duplicate';
	} else if ( normalized !== String( value ?? '' ) ) {
		reason = 'normalized';
	}

	return {
		chartTag,
		normalized,
		reason,
	};
}
export function flattenBlocks( blocks = [] ) {
	return blocks.flatMap( ( block ) => [
		block,
		...flattenBlocks( block.innerBlocks || [] ),
	] );
}

export function getChartBlockReferences( blocks = [] ) {
	return flattenBlocks( blocks )
		.filter( ( block ) => block.name === 'chartquill/chart' )
		.map( ( block ) => ( {
			chartDocument: block.attributes?.chartDocument,
			chartTag: sanitizeChartTag( block.attributes?.chartTag ),
			clientId: block.clientId,
			title:
				block.attributes?.chartDocument?.content?.title ||
				block.attributes?.chartTag ||
				'Chart',
		} ) );
}

export function getResolvedChartTags( references = [] ) {
	const usedTags = [];

	return references.reduce( ( resolved, reference ) => {
		const chartTag = createUniqueChartTag(
			reference.chartTag || reference.title || 'chart',
			usedTags
		);

		usedTags.push( chartTag );
		resolved[ reference.clientId ] = chartTag;

		return resolved;
	}, {} );
}
