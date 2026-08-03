import { normalizeChartWidth } from './responsive';

function setRenderDiagnostics( mount, { count, reason, state, width } ) {
	mount.dataset.chartquillRenderCount = String( count );
	mount.dataset.chartquillRenderReason = reason;
	mount.dataset.chartquillState = state;
	mount.dataset.chartquillWidth = String( width );
}

/**
 * Coordinate deterministic initial rendering and coalesced resize rendering.
 *
 * @param {Object}   options        Renderer options.
 * @param {Element}  options.mount  Element that owns the rendered chart.
 * @param {Function} options.render Render callback receiving width and document.
 * @return {Object} Responsive renderer controller.
 */
export function createResponsiveChartRenderer( { mount, render } ) {
	const ownerDocument = mount.ownerDocument;
	const ownerWindow = ownerDocument?.defaultView;
	let destroyed = false;
	let frame = null;
	let observer = null;
	let plot = null;
	let renderCount = 0;
	let renderedWidth = null;

	const renderNow = ( { force = false, reason = 'extension' } = {} ) => {
		if ( destroyed ) {
			return null;
		}

		const width = normalizeChartWidth( mount.clientWidth );

		if ( ! force && width === renderedWidth ) {
			return plot;
		}

		renderCount += 1;
		setRenderDiagnostics( mount, {
			count: renderCount,
			reason,
			state: 'rendering',
			width,
		} );

		try {
			const nextPlot = render( { ownerDocument, width } );

			mount.replaceChildren( ...( nextPlot ? [ nextPlot ] : [] ) );
			plot = nextPlot;
			renderedWidth = width;
			setRenderDiagnostics( mount, {
				count: renderCount,
				reason,
				state: plot ? 'rendered' : 'unavailable',
				width,
			} );
			return plot;
		} catch ( error ) {
			setRenderDiagnostics( mount, {
				count: renderCount,
				reason,
				state: 'error',
				width,
			} );
			throw error;
		}
	};

	const scheduleResize = () => {
		if ( destroyed || frame !== null ) {
			return;
		}

		if ( typeof ownerWindow?.requestAnimationFrame !== 'function' ) {
			renderNow( { reason: 'resize' } );
			return;
		}

		frame = ownerWindow.requestAnimationFrame( () => {
			frame = null;

			if ( ! destroyed ) {
				renderNow( { reason: 'resize' } );
			}
		} );
	};

	// The first draw must not depend on an iframe animation-frame callback.
	renderNow( { force: true, reason: 'initial' } );

	if ( typeof ownerWindow?.ResizeObserver === 'function' ) {
		observer = new ownerWindow.ResizeObserver( scheduleResize );
		observer.observe( mount );
	}

	return {
		destroy() {
			if ( destroyed ) {
				return;
			}

			destroyed = true;
			if (
				frame !== null &&
				typeof ownerWindow?.cancelAnimationFrame === 'function'
			) {
				ownerWindow.cancelAnimationFrame( frame );
			}
			frame = null;
			observer?.disconnect();
			plot?.remove();
			plot = null;
		},
		renderNow,
	};
}
