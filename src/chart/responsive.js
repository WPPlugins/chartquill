export const MINIMUM_CHART_WIDTH = 240;
export const MAXIMUM_CHART_WIDTH = 1600;
export const DEFAULT_CHART_WIDTH = 640;

function clamp( value, minimum, maximum ) {
	return Math.min( maximum, Math.max( minimum, value ) );
}

/**
 * Keep chart rendering usable in very small containers without allowing a
 * wide-aligned chart to grow without bound. The plot container provides local
 * horizontal scrolling below the minimum instead of overflowing the page.
 *
 * @param {*}      value    Measured container width.
 * @param {number} fallback Width used while a hidden container has no size.
 * @return {number} Safe integer render width.
 */
export function normalizeChartWidth( value, fallback = DEFAULT_CHART_WIDTH ) {
	const candidate = Number( value );
	const fallbackCandidate = Number( fallback );
	const width =
		Number.isFinite( candidate ) && candidate > 0
			? candidate
			: fallbackCandidate;
	const safeWidth =
		Number.isFinite( width ) && width > 0 ? width : DEFAULT_CHART_WIDTH;

	return clamp(
		Math.floor( safeWidth ),
		MINIMUM_CHART_WIDTH,
		MAXIMUM_CHART_WIDTH
	);
}

/**
 * Return margins that preserve useful plotting space at phone widths.
 *
 * @param {*}       width                Chart width.
 * @param {Object}  options              Layout options.
 * @param {boolean} options.horizontal   Whether categories use the y axis.
 * @param {number}  options.longestLabel Longest category label length.
 * @param {boolean} options.showValues   Whether value labels need extra room.
 * @return {Object} Responsive plot margins.
 */
export function getResponsivePlotMargins(
	width,
	{ horizontal = false, longestLabel = 0, showValues = false } = {}
) {
	const safeWidth = normalizeChartWidth( width );
	const compact = safeWidth < 480;
	let marginTop = 20;
	let marginRight = 24;
	let marginLeft = compact ? 48 : 60;

	if ( compact ) {
		marginTop = 16;
		marginRight = 16;
	}

	if ( showValues ) {
		marginTop = compact ? 28 : 32;
	}

	if ( horizontal && showValues ) {
		marginRight = compact ? 64 : 84;
	}

	if ( horizontal ) {
		const ideal = Math.max( 0, Number( longestLabel ) || 0 ) * 7 + 24;
		const maximum = Math.min(
			200,
			Math.max( compact ? 72 : 96, Math.floor( safeWidth * 0.38 ) )
		);

		marginLeft = clamp( ideal, compact ? 56 : 72, maximum );
	}

	return {
		compact,
		marginTop,
		marginRight,
		marginBottom: compact ? 42 : 48,
		marginLeft,
	};
}

/**
 * Truncate visual axis labels at constrained widths. Full values remain in
 * tooltips and in the semantic data table rendered by PHP.
 *
 * @param {*} width Chart width.
 * @return {(value: *) => string} Observable Plot tick formatter.
 */
export function getResponsiveCategoryTickFormatter( width ) {
	const safeWidth = normalizeChartWidth( width );
	let maximumLength = 42;

	if ( safeWidth < 360 ) {
		maximumLength = 12;
	} else if ( safeWidth < 480 ) {
		maximumLength = 18;
	} else if ( safeWidth < 720 ) {
		maximumLength = 28;
	}

	return ( value ) => {
		const label = String( value ?? '' );
		const characters = Array.from( label );

		return characters.length > maximumLength
			? characters.slice( 0, maximumLength - 1 ).join( '' ) + '…'
			: label;
	};
}
