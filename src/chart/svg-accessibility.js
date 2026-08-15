const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
let accessibleGraphicSequence = 0;

function getDirectMetadataElements( svg ) {
	return Array.from( svg.children ).filter(
		( child ) =>
			child.getAttribute( 'data-chartquill-accessibility' ) === 'true'
	);
}

/**
 * Give a generated SVG a robust accessible name and optional description.
 * Use an ARIA label rather than a top-level SVG title. Browsers expose SVG
 * title elements as native hover tooltips, which competes with Plot's
 * data-point interaction. A direct description node remains available for the
 * chart summary without changing mark-level titles used by chart libraries.
 *
 * @param {SVGElement} svg                 Generated chart SVG.
 * @param {Object}     options             Accessible text.
 * @param {string}     options.title       Accessible chart title.
 * @param {string}     options.description Optional chart summary.
 * @return {SVGElement} The same SVG.
 */
export function applySvgAccessibility(
	svg,
	{ title = 'Chart', description = '' } = {}
) {
	if ( ! svg?.setAttribute || ! svg.ownerDocument ) {
		return svg;
	}

	getDirectMetadataElements( svg ).forEach( ( element ) => element.remove() );

	const sequence = ++accessibleGraphicSequence;
	const accessibleTitle = String( title || 'Chart' ).trim() || 'Chart';
	const descriptionText = String( description || '' ).trim();

	svg.setAttribute( 'role', 'img' );
	svg.setAttribute( 'focusable', 'false' );
	svg.setAttribute( 'aria-label', accessibleTitle );
	svg.removeAttribute( 'aria-labelledby' );
	svg.removeAttribute( 'aria-description' );
	svg.removeAttribute( 'aria-describedby' );

	if ( descriptionText ) {
		const descriptionId = `chartquill-graphic-description-${ sequence }`;
		const descriptionElement = svg.ownerDocument.createElementNS(
			SVG_NAMESPACE,
			'desc'
		);

		descriptionElement.id = descriptionId;
		descriptionElement.textContent = descriptionText;
		descriptionElement.setAttribute(
			'data-chartquill-accessibility',
			'true'
		);
		svg.prepend( descriptionElement );
		svg.setAttribute( 'aria-describedby', descriptionId );
	}

	return svg;
}
