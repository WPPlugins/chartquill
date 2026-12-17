/**
 * Shared layout only: paid compact compilers live in the premium bundle.
 *
 * @param {Object} document Chart document.
 */
export function isCompactChartDocument( document ) {
	return Boolean(
		( document?.recipe?.id === 'line' &&
			document.recipe.options?.mode === 'sparkline' ) ||
			document?.recipe?.options?.compact === true
	);
}

export function getCompactPlotOptions( width = 320 ) {
	return {
		width: Math.min( width, 320 ),
		height: 96,
		marginTop: 10,
		marginRight: 10,
		marginBottom: 10,
		marginLeft: 10,
		chartquillLegend: null,
	};
}
