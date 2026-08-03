export function createChartLegend( descriptor, ownerDocument = document ) {
	const legend = ownerDocument.createElement( 'div' );
	const legendLabel = ownerDocument.createElement( 'span' );
	const legendList = ownerDocument.createElement( 'ul' );

	legend.className = 'chartquill-chart__legend';
	legend.setAttribute( 'role', 'group' );
	legend.setAttribute( 'aria-label', descriptor.label );
	legendLabel.className = 'chartquill-chart__legend-label';
	legendLabel.setAttribute( 'aria-hidden', 'true' );
	legendLabel.textContent = descriptor.label + ':';
	legendList.className = 'chartquill-chart__legend-list';
	legendList.setAttribute( 'role', 'list' );

	descriptor.items.forEach( ( item ) => {
		const listItem = ownerDocument.createElement( 'li' );
		const swatch = ownerDocument.createElement( 'span' );

		listItem.className = 'chartquill-chart__legend-item';
		swatch.className = 'chartquill-chart__legend-swatch';
		swatch.setAttribute( 'aria-hidden', 'true' );
		swatch.style.backgroundColor = item.color;
		listItem.append( swatch, item.label );
		legendList.append( listItem );
	} );

	legend.append( legendLabel, legendList );

	return legend;
}
