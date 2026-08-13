import { applySvgAccessibility } from './svg-accessibility';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const FULL_CIRCLE = Math.PI * 2;
const START_ANGLE = -Math.PI / 2;
const MINIMUM_LABEL_PERCENTAGE = 6;

function createSvgElement( ownerDocument, name ) {
	return ownerDocument.createElementNS( SVG_NAMESPACE, name );
}

function toPositiveNumber( value, fallback ) {
	const number = Number( value );

	return Number.isFinite( number ) && number > 0 ? number : fallback;
}

function clamp( value, minimum, maximum ) {
	return Math.min( maximum, Math.max( minimum, value ) );
}

function formatCoordinate( value ) {
	const rounded = Math.round( value * 10000 ) / 10000;

	return Object.is( rounded, -0 ) ? '0' : String( rounded );
}

function polarPoint( centerX, centerY, radius, angle ) {
	return {
		x: centerX + radius * Math.cos( angle ),
		y: centerY + radius * Math.sin( angle ),
	};
}

function pointCommand( point ) {
	return `${ formatCoordinate( point.x ) } ${ formatCoordinate( point.y ) }`;
}

function createFullCirclePath( centerX, centerY, outerRadius, innerRadius ) {
	const outerStart = polarPoint( centerX, centerY, outerRadius, START_ANGLE );
	const outerMiddle = polarPoint(
		centerX,
		centerY,
		outerRadius,
		START_ANGLE + Math.PI
	);
	const outerArcs = [
		`M ${ pointCommand( outerStart ) }`,
		`A ${ formatCoordinate( outerRadius ) } ${ formatCoordinate(
			outerRadius
		) } 0 1 1 ${ pointCommand( outerMiddle ) }`,
		`A ${ formatCoordinate( outerRadius ) } ${ formatCoordinate(
			outerRadius
		) } 0 1 1 ${ pointCommand( outerStart ) }`,
	];

	if ( innerRadius <= 0 ) {
		return [
			`M ${ formatCoordinate( centerX ) } ${ formatCoordinate(
				centerY
			) }`,
			`L ${ pointCommand( outerStart ) }`,
			...outerArcs.slice( 1 ),
			'Z',
		].join( ' ' );
	}

	const innerStart = polarPoint( centerX, centerY, innerRadius, START_ANGLE );
	const innerMiddle = polarPoint(
		centerX,
		centerY,
		innerRadius,
		START_ANGLE + Math.PI
	);

	return [
		...outerArcs,
		`L ${ pointCommand( innerStart ) }`,
		`A ${ formatCoordinate( innerRadius ) } ${ formatCoordinate(
			innerRadius
		) } 0 1 0 ${ pointCommand( innerMiddle ) }`,
		`A ${ formatCoordinate( innerRadius ) } ${ formatCoordinate(
			innerRadius
		) } 0 1 0 ${ pointCommand( innerStart ) }`,
		'Z',
	].join( ' ' );
}

function createSlicePath(
	centerX,
	centerY,
	outerRadius,
	innerRadius,
	startAngle,
	endAngle
) {
	const angle = endAngle - startAngle;

	if ( angle >= FULL_CIRCLE - Number.EPSILON * 100 ) {
		return createFullCirclePath(
			centerX,
			centerY,
			outerRadius,
			innerRadius
		);
	}

	const outerStart = polarPoint( centerX, centerY, outerRadius, startAngle );
	const outerEnd = polarPoint( centerX, centerY, outerRadius, endAngle );
	const largeArc = angle > Math.PI ? 1 : 0;
	const path = [
		`M ${ formatCoordinate( centerX ) } ${ formatCoordinate( centerY ) }`,
		`L ${ pointCommand( outerStart ) }`,
		`A ${ formatCoordinate( outerRadius ) } ${ formatCoordinate(
			outerRadius
		) } 0 ${ largeArc } 1 ${ pointCommand( outerEnd ) }`,
		'Z',
	];

	if ( innerRadius <= 0 ) {
		return path.join( ' ' );
	}

	const innerStart = polarPoint( centerX, centerY, innerRadius, startAngle );
	const innerEnd = polarPoint( centerX, centerY, innerRadius, endAngle );

	return [
		`M ${ pointCommand( outerStart ) }`,
		`A ${ formatCoordinate( outerRadius ) } ${ formatCoordinate(
			outerRadius
		) } 0 ${ largeArc } 1 ${ pointCommand( outerEnd ) }`,
		`L ${ pointCommand( innerEnd ) }`,
		`A ${ formatCoordinate( innerRadius ) } ${ formatCoordinate(
			innerRadius
		) } 0 ${ largeArc } 0 ${ pointCommand( innerStart ) }`,
		'Z',
	].join( ' ' );
}

function getPercentage( slice, total ) {
	const calculated = total > 0 ? ( slice.value / total ) * 100 : 0;
	const supplied = Number( slice.percentage );

	if ( ! Number.isFinite( supplied ) || supplied < 0 ) {
		return calculated;
	}

	if (
		supplied <= 1 &&
		Math.abs( supplied * 100 - calculated ) <
			Math.abs( supplied - calculated )
	) {
		return supplied * 100;
	}

	return supplied;
}

function formatPercentage( percentage ) {
	const rounded = Math.round( percentage * 10 ) / 10;

	return `${ rounded }%`;
}

function getTooltip( slice, percentage ) {
	if ( typeof slice.tooltip === 'string' && slice.tooltip.trim() ) {
		return slice.tooltip;
	}

	return `${ slice.category }: ${ slice.value } (${ formatPercentage(
		percentage
	) })`;
}

function appendSliceLabel(
	svg,
	ownerDocument,
	text,
	centerX,
	centerY,
	labelRadius,
	angle
) {
	const position = polarPoint( centerX, centerY, labelRadius, angle );
	const label = createSvgElement( ownerDocument, 'text' );

	label.classList.add( 'chartquill-radial-chart__value' );
	label.setAttribute( 'x', formatCoordinate( position.x ) );
	label.setAttribute( 'y', formatCoordinate( position.y ) );
	label.setAttribute( 'text-anchor', 'middle' );
	label.setAttribute( 'dominant-baseline', 'middle' );
	label.setAttribute( 'aria-hidden', 'true' );
	label.textContent = text;
	svg.append( label );
}

function appendCenterTotal(
	svg,
	ownerDocument,
	centerX,
	centerY,
	model,
	total
) {
	const centerTotal = createSvgElement( ownerDocument, 'text' );
	const formattedTotal =
		typeof model.formattedTotal === 'string' && model.formattedTotal.trim()
			? model.formattedTotal
			: String( total );

	centerTotal.classList.add( 'chartquill-radial-chart__center-total' );
	centerTotal.setAttribute( 'x', formatCoordinate( centerX ) );
	centerTotal.setAttribute( 'y', formatCoordinate( centerY ) );
	centerTotal.setAttribute( 'text-anchor', 'middle' );
	centerTotal.setAttribute( 'dominant-baseline', 'middle' );
	centerTotal.setAttribute( 'aria-hidden', 'true' );
	centerTotal.textContent = formattedTotal;
	svg.append( centerTotal );
}

/**
 * Render a dependency-free pie or donut chart from a compiled radial plan.
 *
 * @param {Object}   plan          Compiled chart render plan.
 * @param {Document} ownerDocument Document used to create the SVG nodes.
 * @return {SVGElement} Responsive chart SVG.
 */
export function renderRadialChart( plan, ownerDocument = document ) {
	const model = plan?.model ?? {};
	const width = toPositiveNumber( model.width, 640 );
	const height = toPositiveNumber( model.height, 400 );
	const centerX = width / 2;
	const centerY = height / 2;
	const outerRadius = Math.max( 0, Math.min( width, height ) / 2 - 16 );
	const innerRadiusRatio = clamp(
		Number.isFinite( Number( model.innerRadiusRatio ) )
			? Number( model.innerRadiusRatio )
			: 0,
		0,
		0.95
	);
	const innerRadius = outerRadius * innerRadiusRatio;
	const slices = ( Array.isArray( model.slices ) ? model.slices : [] )
		.map( ( slice ) => ( { ...slice, value: Number( slice.value ) } ) )
		.filter(
			( slice ) => Number.isFinite( slice.value ) && slice.value > 0
		);
	const sliceTotal = slices.reduce( ( sum, slice ) => sum + slice.value, 0 );
	const suppliedTotal = Number( model.total );
	const total =
		Number.isFinite( suppliedTotal ) && suppliedTotal > 0
			? suppliedTotal
			: sliceTotal;
	const geometryTotal = sliceTotal > 0 ? sliceTotal : total;
	const svg = createSvgElement( ownerDocument, 'svg' );

	svg.classList.add( 'chartquill-radial-chart' );
	svg.setAttribute( 'viewBox', `0 0 ${ width } ${ height }` );
	svg.setAttribute( 'width', '100%' );
	svg.style.height = 'auto';
	svg.setAttribute( 'preserveAspectRatio', 'xMidYMid meet' );

	let currentAngle = START_ANGLE;

	slices.forEach( ( slice ) => {
		const sliceAngle =
			geometryTotal > 0
				? ( slice.value / geometryTotal ) * FULL_CIRCLE
				: 0;
		const endAngle = currentAngle + sliceAngle;
		const percentage = getPercentage( slice, total );
		const tooltip = getTooltip( slice, percentage );
		const path = createSvgElement( ownerDocument, 'path' );
		const title = createSvgElement( ownerDocument, 'title' );

		path.classList.add( 'chartquill-radial-chart__slice' );
		path.setAttribute(
			'd',
			createSlicePath(
				centerX,
				centerY,
				outerRadius,
				innerRadius,
				currentAngle,
				endAngle
			)
		);
		path.setAttribute( 'fill', slice.color || 'currentColor' );
		title.textContent = tooltip;
		path.append( title );
		svg.append( path );

		if ( model.showValues && percentage >= MINIMUM_LABEL_PERCENTAGE ) {
			const labelRadius =
				innerRadius + ( outerRadius - innerRadius ) * 0.56;
			const labelText =
				model.labelStyle === 'value' &&
				typeof slice.formattedValue === 'string'
					? slice.formattedValue
					: formatPercentage( percentage );

			appendSliceLabel(
				svg,
				ownerDocument,
				labelText,
				centerX,
				centerY,
				labelRadius,
				currentAngle + sliceAngle / 2
			);
		}

		currentAngle = endAngle;
	} );

	if ( innerRadius > 0 && model.showCenterTotal ) {
		appendCenterTotal( svg, ownerDocument, centerX, centerY, model, total );
	}

	return applySvgAccessibility( svg, {
		title: plan?.ariaLabel,
		description: plan?.ariaDescription,
	} );
}
