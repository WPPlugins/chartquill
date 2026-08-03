/**
 * Normalize defaults supplied by the WordPress settings page.
 *
 * Failing closed keeps new charts aligned with the stable block.json and
 * ChartDocument defaults when the inline configuration is missing or malformed.
 *
 * @param {*} value Candidate new-chart defaults.
 * @return {{ color: string|null }} Normalized defaults.
 */
export function normalizeNewChartDefaults( value ) {
	const color =
		typeof value?.color === 'string'
			? value.color.trim().toLowerCase()
			: '';

	return {
		color: /^#[0-9a-f]{6}$/.test( color ) ? color : null,
	};
}

/**
 * Read editor-only defaults injected before the common block editor script.
 *
 * @param {typeof globalThis} scope Browser-like global scope.
 * @return {{ color: string|null }} Normalized defaults.
 */
export function getNewChartDefaults( scope = globalThis ) {
	return normalizeNewChartDefaults(
		scope?.chartquillEditorSettings?.newChartDefaults
	);
}

/**
 * Read the safe Freemius pricing-page URL injected for administrators.
 *
 * @param {typeof globalThis} scope Browser-like global scope.
 * @return {string} Upgrade URL, or an empty string when unavailable.
 */
export function getUpgradeUrl( scope = globalThis ) {
	const value = scope?.chartquillEditorSettings?.upgradeUrl;
	return typeof value === 'string' ? value.trim() : '';
}

export function applyNewChartDefaults( document, defaults ) {
	return {
		...document,
		appearance: {
			...document.appearance,
			color: normalizeNewChartDefaults( defaults ).color,
		},
	};
}
