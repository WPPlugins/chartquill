import { __, sprintf } from '@wordpress/i18n';

function normalizeItems( items ) {
	return Array.isArray( items )
		? items.map( ( item ) => String( item ?? '' ).trim() ).filter( Boolean )
		: [];
}

/**
 * Build one compact, keyboard- and touch-friendly value browser for a chart.
 *
 * Pointer users retain Observable Plot's on-mark tips. This companion avoids
 * turning every SVG mark into a separate tab stop while still exposing the
 * same formatted values to keyboard, touch, and assistive-technology users.
 *
 * @param {Array<string>} items         Formatted values in visual order.
 * @param {Document}      ownerDocument Document that owns the chart mount.
 * @return {HTMLElement|null} Value explorer, or null when no values exist.
 */
export function createChartValueExplorer( items, ownerDocument = document ) {
	const values = normalizeItems( items );

	if ( ! values.length ) {
		return null;
	}

	const details = ownerDocument.createElement( 'details' );
	const summary = ownerDocument.createElement( 'summary' );
	const controls = ownerDocument.createElement( 'div' );
	const previous = ownerDocument.createElement( 'button' );
	const output = ownerDocument.createElement( 'output' );
	const next = ownerDocument.createElement( 'button' );
	let index = 0;

	details.className = 'chartquill-chart__value-details';
	summary.textContent = __( 'Explore chart values', 'chartquill' );
	controls.className = 'chartquill-chart__value-controls';
	controls.setAttribute( 'aria-label', __( 'Chart values', 'chartquill' ) );
	previous.type = 'button';
	previous.textContent = __( 'Previous', 'chartquill' );
	next.type = 'button';
	next.textContent = __( 'Next', 'chartquill' );
	output.className = 'chartquill-chart__value-output';
	output.setAttribute( 'aria-live', 'polite' );
	output.setAttribute( 'aria-atomic', 'true' );

	const render = () => {
		output.textContent = sprintf(
			/* translators: 1: current value number, 2: total values, 3: formatted chart value. */
			__( '%1$d of %2$d · %3$s', 'chartquill' ),
			index + 1,
			values.length,
			values[ index ]
		);
		previous.disabled = index === 0;
		next.disabled = index === values.length - 1;
	};

	previous.addEventListener( 'click', () => {
		index = Math.max( 0, index - 1 );
		render();
	} );
	next.addEventListener( 'click', () => {
		index = Math.min( values.length - 1, index + 1 );
		render();
	} );
	controls.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Home' ) {
			index = 0;
		} else if ( event.key === 'End' ) {
			index = values.length - 1;
		} else if ( event.key === 'ArrowLeft' || event.key === 'ArrowUp' ) {
			index = Math.max( 0, index - 1 );
		} else if ( event.key === 'ArrowRight' || event.key === 'ArrowDown' ) {
			index = Math.min( values.length - 1, index + 1 );
		} else {
			return;
		}

		event.preventDefault();
		render();
	} );

	render();
	controls.append( previous, output, next );
	details.append( summary, controls );

	return details;
}
