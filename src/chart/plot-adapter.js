import {
	areaY,
	barX,
	barY,
	binX,
	boxY,
	cell,
	dot,
	linearRegressionY,
	lineY,
	plot,
	pointer,
	rectX,
	rectY,
	ruleX,
	ruleY,
	stackX,
	stackY,
	text,
	tickX,
	tickY,
	tip,
	windowY,
} from '@observablehq/plot';

import { validateChartDocument } from './chart-document';
import { createChartLegend } from './legend';
import { applySharedRenderOptions } from './option-schemas';
import { renderRadialChart } from './radial-renderer';
import { getChartRecipe } from './recipe-registry';
import {
	createChartAdornment,
	decoratePlotOptions,
	resolveRenderingDocument,
} from './presentation-extensions';
import { normalizeChartWidth } from './responsive';
import { applySvgAccessibility } from './svg-accessibility';
import { createChartValueExplorer } from './value-details';

const plotPrimitives = Object.freeze( {
	barX,
	areaY,
	barY,
	binX,
	boxY,
	cell,
	dot,
	lineY,
	linearRegressionY,
	pointer,
	ruleX,
	ruleY,
	windowY,
	rectX,
	rectY,
	text,
	tickX,
	tickY,
	tip,
	stackX,
	stackY,
} );

export function compileChartDocumentToPlotOptions(
	value,
	{ width = 640, fallbackAriaLabel = 'Chart' } = {}
) {
	const validation = validateChartDocument( value );

	if ( ! validation.valid ) {
		return null;
	}

	const document = resolveRenderingDocument( validation.document );
	const recipe = getChartRecipe(
		document.recipe.id,
		document.recipe.version
	);

	const normalizedWidth = normalizeChartWidth( width );
	const compiled = recipe
		? recipe.compile( {
				Plot: plotPrimitives,
				document,
				width: normalizedWidth,
				fallbackAriaLabel,
		  } )
		: null;

	if ( ! compiled ) {
		return null;
	}

	return applySharedRenderOptions(
		decoratePlotOptions( compiled, {
			Plot: plotPrimitives,
			document,
			width: normalizedWidth,
			fallbackAriaLabel,
		} ),
		document
	);
}

export function getPrimaryPlotSvg( chart ) {
	if ( chart?.localName === 'svg' ) {
		return chart;
	}

	const svgs = Array.from( chart?.querySelectorAll?.( 'svg' ) ?? [] );
	return svgs.at( -1 ) ?? null;
}
export function renderChartDocument(
	value,
	{
		ownerDocument = document,
		includeAdornment = false,
		...compileOptions
	} = {}
) {
	const compiledOptions = compileChartDocumentToPlotOptions(
		value,
		compileOptions
	);

	if ( ! compiledOptions ) {
		return null;
	}

	const {
		chartquillLegend,
		chartquillValueDetails,
		renderer,
		...plotOptions
	} = compiledOptions;
	const chart =
		renderer === 'radial'
			? renderRadialChart( compiledOptions, ownerDocument )
			: plot( { ...plotOptions, document: ownerDocument } );

	if ( renderer !== 'radial' ) {
		const svg = getPrimaryPlotSvg( chart );

		applySvgAccessibility( svg, {
			title: compiledOptions.ariaLabel,
			description: compiledOptions.ariaDescription,
		} );
	}

	const chartDocument = chart.ownerDocument || ownerDocument;
	const valueExplorer = createChartValueExplorer(
		chartquillValueDetails,
		chartDocument
	);
	const adornment = includeAdornment
		? createChartAdornment( value, chartDocument )
		: null;

	if ( ! chartquillLegend && ! valueExplorer && ! adornment ) {
		return chart;
	}

	const visual = chartDocument.createElement( 'div' );

	visual.className = 'chartquill-chart__visual';
	if ( adornment ) {
		visual.append( adornment );
	}
	if ( chartquillLegend ) {
		const legend = createChartLegend( chartquillLegend, chartDocument );
		if ( chartquillLegend.position === 'bottom' ) {
			visual.append( chart, legend );
		} else {
			visual.append( legend, chart );
		}
	} else {
		visual.append( chart );
	}

	if ( valueExplorer ) {
		visual.append( valueExplorer );
	}

	return visual;
}
