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
 * Native title/desc nodes work alongside ARIA across more browser and assistive
 * technology combinations than an aria-label alone.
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
	const titleId = `chartquill-graphic-title-${ sequence }`;
	const descriptionText = String( description || '' ).trim();
	const titleElement = svg.ownerDocument.createElementNS(
		SVG_NAMESPACE,
		'title'
	);

	titleElement.id = titleId;
	titleElement.textContent = String( title || 'Chart' ).trim() || 'Chart';
	titleElement.setAttribute( 'data-chartquill-accessibility', 'true' );
	svg.prepend( titleElement );

	svg.setAttribute( 'role', 'img' );
	svg.setAttribute( 'focusable', 'false' );
	svg.setAttribute( 'aria-labelledby', titleId );
	svg.removeAttribute( 'aria-label' );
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
		titleElement.after( descriptionElement );
		svg.setAttribute( 'aria-describedby', descriptionId );
	}

	return svg;
}
