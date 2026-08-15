export function createChartLegend( descriptor, ownerDocument = document ) {
	const legend = ownerDocument.createElement( 'div' );

	legend.className = 'chartquill-chart__legend';
	legend.setAttribute( 'role', 'group' );
	legend.setAttribute( 'aria-label', descriptor.label );

	const sections = Array.isArray( descriptor.sections )
		? descriptor.sections
		: [ descriptor ];

	sections.forEach( ( section ) => {
		const sectionElement = ownerDocument.createElement( 'div' );
		const legendLabel = ownerDocument.createElement( 'span' );
		const legendList = ownerDocument.createElement( 'ul' );

		sectionElement.className = 'chartquill-chart__legend-section';
		legendLabel.className = 'chartquill-chart__legend-label';
		legendLabel.setAttribute( 'aria-hidden', 'true' );
		legendLabel.textContent = section.label + ':';
		legendList.className = 'chartquill-chart__legend-list';
		legendList.setAttribute( 'role', 'list' );

		section.items.forEach( ( item ) => {
			const listItem = ownerDocument.createElement( 'li' );
			const swatch = ownerDocument.createElement( 'span' );

			listItem.className = 'chartquill-chart__legend-item';
			swatch.className = 'chartquill-chart__legend-swatch';
			swatch.setAttribute( 'aria-hidden', 'true' );
			if ( item.kind === 'size' ) {
				swatch.classList.add( 'is-size' );
				swatch.style.width = item.size + 'px';
				swatch.style.height = item.size + 'px';
			} else {
				swatch.style.backgroundColor = item.color;
			}
			listItem.append( swatch, item.label );
			legendList.append( listItem );
		} );

		sectionElement.append( legendLabel, legendList );
		legend.append( sectionElement );
	} );

	return legend;
}
