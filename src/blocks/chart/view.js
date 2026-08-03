import { normalizeChartDocument } from '../../chart/chart-document';
import { renderChartDocument } from '../../chart/plot-adapter';
import { subscribeRecipeModeExtensions } from '../../chart/recipe-mode-extensions';
import { createResponsiveChartRenderer } from '../../chart/responsive-renderer';

const instances = new WeakMap();
const mountedCharts = new Set();

function readChartDocument( element ) {
	const documentElement = element.querySelector(
		'.chartquill-chart__document'
	);

	if ( ! documentElement ) {
		return null;
	}

	try {
		return normalizeChartDocument(
			JSON.parse( documentElement.textContent || '{}' )
		);
	} catch {
		return null;
	}
}

function mountChart( element ) {
	const mount = element.querySelector( '.chartquill-chart__plot' );

	if ( ! mount ) {
		return;
	}

	const renderer = createResponsiveChartRenderer( {
		mount,
		render: ( { ownerDocument, width } ) => {
			const chartDocument = readChartDocument( element );

			return chartDocument
				? renderChartDocument( chartDocument, {
						ownerDocument,
						width,
				  } )
				: null;
		},
	} );

	instances.set( element, renderer );
	mountedCharts.add( element );
}

subscribeRecipeModeExtensions( () => {
	mountedCharts.forEach( ( element ) => {
		instances
			.get( element )
			?.renderNow( { force: true, reason: 'extension' } );
	} );
} );

document
	.querySelectorAll( '.wp-block-chartquill-chart' )
	.forEach( ( element ) => mountChart( element ) );
