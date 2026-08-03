export function getMarkIdentity( document, row ) {
	const recipeId = document?.recipe?.id;
	const mode = document?.recipe?.options?.mode;

	if ( recipeId === 'bar' && mode === 'single' ) {
		const category = String( row?.[ document.encoding.x ] ?? '' ).trim();

		return category
			? { key: JSON.stringify( [ 'bar', category ] ), label: category }
			: null;
	}

	if ( recipeId === 'scatter' ) {
		const x = row?.[ document.encoding.x ];
		const y = row?.[ document.encoding.y ];
		const series = document.encoding.series
			? String( row?.[ document.encoding.series ] ?? '' ).trim()
			: '';
		const label = series ? `${ series }: ${ x }, ${ y }` : `${ x }, ${ y }`;

		return {
			key: JSON.stringify( [ 'scatter', x, y, series ] ),
			label,
		};
	}

	if ( recipeId === 'line' && mode === 'line' ) {
		const x = row?.[ document.encoding.x ];
		const y = row?.[ document.encoding.y ];
		const series = document.encoding.series
			? String( row?.[ document.encoding.series ] ?? '' ).trim()
			: '';
		const label = series ? series + ': ' + x + ', ' + y : x + ', ' + y;

		return {
			key: JSON.stringify( [ 'line', x, y, series ] ),
			label,
		};
	}

	return null;
}

export function getMarkChoices( document ) {
	return ( document?.data?.rows || [] )
		.map( ( row, index ) => getMarkIdentity( document, row, index ) )
		.filter( Boolean );
}
