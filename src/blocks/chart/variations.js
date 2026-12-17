import { registerBlockVariation } from '@wordpress/blocks';
import { __ } from '@wordpress/i18n';

import {
	createDefaultChartDocument,
	normalizeChartDocument,
} from '../../chart/chart-document';
import { applyNewChartDefaults } from './editor-settings';
import {
	getChartFamilies,
	getChartSubtype,
	registerChartSubtypeDocument,
} from './chart-type-registry';

function createRecipeDocument( {
	recipeId,
	options,
	data,
	encoding,
	content,
	presentation = {},
	appearance = {},
	newChartDefaults = {},
} ) {
	const document = applyNewChartDefaults(
		createDefaultChartDocument(),
		newChartDefaults
	);

	return normalizeChartDocument( {
		...document,
		recipe: {
			id: recipeId,
			version: 1,
			options,
		},
		data,
		encoding,
		content: {
			...document.content,
			...content,
		},
		presentation: {
			...document.presentation,
			...presentation,
		},
		appearance: {
			...document.appearance,
			...appearance,
		},
	} );
}

function createBarDocument( orientation, mode = 'single', newChartDefaults ) {
	const document = applyNewChartDefaults(
		createDefaultChartDocument(),
		newChartDefaults
	);

	document.recipe.options.orientation = orientation;
	document.recipe.options.mode = mode;
	document.data = {
		columns: [
			{
				...document.data.columns[ 0 ],
				label: __( 'Category', 'chartquill' ),
			},
			{
				...document.data.columns[ 1 ],
				label: __( 'Value', 'chartquill' ),
			},
		],
		rows: [
			{ category: __( 'Research', 'chartquill' ), value: 42 },
			{ category: __( 'Design', 'chartquill' ), value: 68 },
			{ category: __( 'Development', 'chartquill' ), value: 91 },
		],
	};
	document.content = {
		...document.content,
		title: __( 'Project activity', 'chartquill' ),
		summary: __(
			'Development has the highest activity in this sample dataset.',
			'chartquill'
		),
		source: __( 'Sample data', 'chartquill' ),
	};

	if ( mode === 'grouped' ) {
		document.data = {
			columns: [
				{
					id: 'quarter',
					label: __( 'Quarter', 'chartquill' ),
					type: 'string',
				},
				{
					id: 'region',
					label: __( 'Region', 'chartquill' ),
					type: 'string',
				},
				{
					id: 'revenue',
					label: __( 'Revenue', 'chartquill' ),
					type: 'number',
				},
			],
			rows: [
				{
					quarter: __( 'Q1', 'chartquill' ),
					region: __( 'North', 'chartquill' ),
					revenue: 42,
				},
				{
					quarter: __( 'Q1', 'chartquill' ),
					region: __( 'South', 'chartquill' ),
					revenue: 31,
				},
				{
					quarter: __( 'Q2', 'chartquill' ),
					region: __( 'North', 'chartquill' ),
					revenue: 58,
				},
				{
					quarter: __( 'Q2', 'chartquill' ),
					region: __( 'South', 'chartquill' ),
					revenue: 47,
				},
				{
					quarter: __( 'Q3', 'chartquill' ),
					region: __( 'North', 'chartquill' ),
					revenue: 72,
				},
				{
					quarter: __( 'Q3', 'chartquill' ),
					region: __( 'South', 'chartquill' ),
					revenue: 64,
				},
			],
		};
		document.encoding = {
			x: 'quarter',
			y: 'revenue',
			series: 'region',
		};
		document.content = {
			...document.content,
			title: __( 'Quarterly revenue by region', 'chartquill' ),
			summary: __(
				'Revenue rose in both regions, with North leading each quarter.',
				'chartquill'
			),
			source: __( 'Sample data', 'chartquill' ),
			unit: '',
		};
		document.appearance.colorMode = 'series';
	} else if ( mode === 'dot' ) {
		document.content.title = __(
			'Project activity dot plot',
			'chartquill'
		);
		document.content.summary = __(
			'Development has the highest activity, shown with precise position markers.',
			'chartquill'
		);
	} else if ( mode === 'lollipop' ) {
		document.content.title = __(
			'Project activity lollipop chart',
			'chartquill'
		);
		document.content.summary = __(
			'Development has the highest activity, shown with lightweight stems and markers.',
			'chartquill'
		);
	} else if ( mode === 'funnel' ) {
		document.data.rows = [
			{ category: __( 'Website visits', 'chartquill' ), value: 12500 },
			{ category: __( 'Product views', 'chartquill' ), value: 7200 },
			{ category: __( 'Trial starts', 'chartquill' ), value: 3100 },
			{ category: __( 'Purchases', 'chartquill' ), value: 1450 },
		];
		document.content.title = __( 'Customer journey funnel', 'chartquill' );
		document.content.summary = __(
			'Each stage shows how many people continued through the customer journey.',
			'chartquill'
		);
		document.presentation.showGrid = false;
		document.presentation.showValues = true;
	}

	return normalizeChartDocument( document );
}

function createLineDocument( newChartDefaults ) {
	return createRecipeDocument( {
		newChartDefaults,
		recipeId: 'line',
		options: {
			mode: 'line',
			xScale: 'auto',
			showPoints: true,
		},
		data: {
			columns: [
				{
					id: 'month',
					label: __( 'Month', 'chartquill' ),
					type: 'string',
				},
				{
					id: 'plan',
					label: __( 'Plan', 'chartquill' ),
					type: 'string',
				},
				{
					id: 'signups',
					label: __( 'Sign-ups', 'chartquill' ),
					type: 'number',
				},
			],
			rows: [
				{
					month: __( 'January', 'chartquill' ),
					plan: __( 'Starter', 'chartquill' ),
					signups: 24,
				},
				{
					month: __( 'January', 'chartquill' ),
					plan: __( 'Pro', 'chartquill' ),
					signups: 16,
				},
				{
					month: __( 'February', 'chartquill' ),
					plan: __( 'Starter', 'chartquill' ),
					signups: 31,
				},
				{
					month: __( 'February', 'chartquill' ),
					plan: __( 'Pro', 'chartquill' ),
					signups: 22,
				},
				{
					month: __( 'March', 'chartquill' ),
					plan: __( 'Starter', 'chartquill' ),
					signups: 38,
				},
				{
					month: __( 'March', 'chartquill' ),
					plan: __( 'Pro', 'chartquill' ),
					signups: 29,
				},
			],
		},
		encoding: {
			x: 'month',
			y: 'signups',
			series: 'plan',
		},
		content: {
			title: __( 'Monthly sign-ups by plan', 'chartquill' ),
			summary: __(
				'Sign-ups increased for both plans across the three-month period.',
				'chartquill'
			),
			source: __( 'Sample data', 'chartquill' ),
			unit: '',
		},
		appearance: {
			colorMode: 'series',
			palette: 'chartquill-default',
		},
	} );
}

function createSparklineDocument( newChartDefaults ) {
	return createRecipeDocument( {
		newChartDefaults,
		recipeId: 'line',
		options: { mode: 'sparkline', xScale: 'auto', showPoints: false },
		data: {
			columns: [
				{
					id: 'week',
					label: __( 'Week', 'chartquill' ),
					type: 'number',
				},
				{
					id: 'orders',
					label: __( 'Orders', 'chartquill' ),
					type: 'number',
				},
			],
			rows: [ 24, 28, 25, 34, 31, 39, 36, 44, 42, 49, 46, 58 ].map(
				( orders, index ) => ( { week: index + 1, orders } )
			),
		},
		encoding: { x: 'week', y: 'orders', series: null },
		content: {
			title: __( 'Weekly orders', 'chartquill' ),
			summary: __(
				'Orders rose from 24 to 58 over twelve weeks, with several small dips along the way.',
				'chartquill'
			),
			source: __( 'Sample data', 'chartquill' ),
			unit: '',
		},
		presentation: {
			showGrid: false,
			showValues: false,
			legendPosition: 'hidden',
		},
	} );
}

function createScatterDocument( newChartDefaults ) {
	return createRecipeDocument( {
		newChartDefaults,
		recipeId: 'scatter',
		options: {
			mode: 'points',
		},
		data: {
			columns: [
				{
					id: 'spend',
					label: __( 'Campaign spend', 'chartquill' ),
					type: 'number',
				},
				{
					id: 'conversions',
					label: __( 'Conversions', 'chartquill' ),
					type: 'number',
				},
				{
					id: 'channel',
					label: __( 'Channel', 'chartquill' ),
					type: 'string',
				},
			],
			rows: [
				{
					spend: 18,
					conversions: 24,
					channel: __( 'Search', 'chartquill' ),
				},
				{
					spend: 28,
					conversions: 39,
					channel: __( 'Search', 'chartquill' ),
				},
				{
					spend: 42,
					conversions: 61,
					channel: __( 'Search', 'chartquill' ),
				},
				{
					spend: 16,
					conversions: 17,
					channel: __( 'Social', 'chartquill' ),
				},
				{
					spend: 31,
					conversions: 32,
					channel: __( 'Social', 'chartquill' ),
				},
				{
					spend: 46,
					conversions: 48,
					channel: __( 'Social', 'chartquill' ),
				},
			],
		},
		encoding: {
			x: 'spend',
			y: 'conversions',
			series: 'channel',
		},
		content: {
			title: __( 'Campaign spend and conversions', 'chartquill' ),
			summary: __(
				'Higher campaign spend is associated with more conversions in this sample.',
				'chartquill'
			),
			source: __( 'Sample data', 'chartquill' ),
			unit: '',
		},
		appearance: {
			colorMode: 'series',
			palette: 'chartquill-default',
		},
	} );
}

function createHistogramDocument( newChartDefaults ) {
	return createRecipeDocument( {
		recipeId: 'histogram',
		newChartDefaults,
		options: { mode: 'histogram' },
		data: {
			columns: [
				{
					id: 'duration',
					label: __( 'Completion time', 'chartquill' ),
					type: 'number',
				},
				{
					id: 'observation',
					label: __( 'Observation', 'chartquill' ),
					type: 'string',
				},
			],
			rows: [
				{ duration: 18, observation: 'A' },
				{ duration: 21, observation: 'B' },
				{ duration: 22, observation: 'C' },
				{ duration: 24, observation: 'D' },
				{ duration: 26, observation: 'E' },
				{ duration: 27, observation: 'F' },
				{ duration: 29, observation: 'G' },
				{ duration: 31, observation: 'H' },
				{ duration: 34, observation: 'I' },
				{ duration: 38, observation: 'J' },
				{ duration: 43, observation: 'K' },
				{ duration: 51, observation: 'L' },
			],
		},
		encoding: {
			x: 'duration',
			y: 'duration',
			series: null,
		},
		content: {
			title: __( 'Completion-time distribution', 'chartquill' ),
			summary: __(
				'Most observations fall between 20 and 35 minutes.',
				'chartquill'
			),
			source: __( 'Sample data', 'chartquill' ),
			unit: __( 'minutes', 'chartquill' ),
		},
		appearance: {
			colorMode: 'single',
		},
	} );
}

function createHeatmapDocument( newChartDefaults ) {
	return createRecipeDocument( {
		recipeId: 'heatmap',
		newChartDefaults,
		options: { mode: 'heatmap' },
		data: {
			columns: [
				{
					id: 'day',
					label: __( 'Day', 'chartquill' ),
					type: 'string',
				},
				{
					id: 'channel',
					label: __( 'Channel', 'chartquill' ),
					type: 'string',
				},
				{
					id: 'sessions',
					label: __( 'Sessions', 'chartquill' ),
					type: 'number',
				},
			],
			rows: [
				{
					day: __( 'Monday', 'chartquill' ),
					channel: __( 'Search', 'chartquill' ),
					sessions: 48,
				},
				{
					day: __( 'Monday', 'chartquill' ),
					channel: __( 'Social', 'chartquill' ),
					sessions: 24,
				},
				{
					day: __( 'Monday', 'chartquill' ),
					channel: __( 'Email', 'chartquill' ),
					sessions: 31,
				},
				{
					day: __( 'Tuesday', 'chartquill' ),
					channel: __( 'Search', 'chartquill' ),
					sessions: 62,
				},
				{
					day: __( 'Tuesday', 'chartquill' ),
					channel: __( 'Social', 'chartquill' ),
					sessions: 35,
				},
				{
					day: __( 'Tuesday', 'chartquill' ),
					channel: __( 'Email', 'chartquill' ),
					sessions: 28,
				},
				{
					day: __( 'Wednesday', 'chartquill' ),
					channel: __( 'Search', 'chartquill' ),
					sessions: 71,
				},
				{
					day: __( 'Wednesday', 'chartquill' ),
					channel: __( 'Social', 'chartquill' ),
					sessions: 39,
				},
				{
					day: __( 'Wednesday', 'chartquill' ),
					channel: __( 'Email', 'chartquill' ),
					sessions: 44,
				},
			],
		},
		encoding: {
			x: 'day',
			y: 'channel',
			series: null,
			color: 'sessions',
			size: null,
		},
		content: {
			title: __( 'Sessions by day and channel', 'chartquill' ),
			summary: __(
				'Search generated the strongest activity across all three days.',
				'chartquill'
			),
			source: __( 'Sample data', 'chartquill' ),
			unit: '',
		},
		appearance: {
			colorMode: 'scale',
		},
	} );
}

function createCalendarHeatmapDocument( newChartDefaults ) {
	const start = Date.UTC( 2026, 0, 5 );
	const rows = Array.from( { length: 84 }, ( unused, index ) => {
		const date = new Date( start + index * 86400000 );
		const weekday = index % 7;
		const weekdayLift = weekday < 5 ? 18 + weekday * 4 : 4;
		const campaignLift = index >= 35 && index <= 48 ? 24 : 0;

		return {
			date: date.toISOString().slice( 0, 10 ),
			activity: 22 + weekdayLift + campaignLift + ( ( index * 7 ) % 19 ),
		};
	} );

	return createRecipeDocument( {
		recipeId: 'heatmap',
		newChartDefaults,
		options: { mode: 'calendar' },
		data: {
			columns: [
				{
					id: 'date',
					label: __( 'Date', 'chartquill' ),
					type: 'date',
				},
				{
					id: 'activity',
					label: __( 'Reader activity', 'chartquill' ),
					type: 'number',
				},
			],
			rows,
		},
		encoding: {
			x: 'date',
			y: 'date',
			series: null,
			color: 'activity',
			size: null,
		},
		content: {
			title: __( 'Daily reader activity', 'chartquill' ),
			summary: __(
				'Weekdays are consistently busier, with a visible campaign lift in February.',
				'chartquill'
			),
			source: __( 'Sample data', 'chartquill' ),
			unit: '',
		},
		appearance: {
			colorMode: 'scale',
		},
	} );
}

function createPieDocument( newChartDefaults ) {
	return createRecipeDocument( {
		recipeId: 'pie',
		newChartDefaults,
		options: {
			mode: 'pie',
		},
		data: {
			columns: [
				{
					id: 'channel',
					label: __( 'Channel', 'chartquill' ),
					type: 'string',
				},
				{
					id: 'visits',
					label: __( 'Visits', 'chartquill' ),
					type: 'number',
				},
			],
			rows: [
				{ channel: __( 'Search', 'chartquill' ), visits: 48 },
				{ channel: __( 'Direct', 'chartquill' ), visits: 31 },
				{ channel: __( 'Referral', 'chartquill' ), visits: 21 },
			],
		},
		encoding: {
			x: 'channel',
			y: 'visits',
			series: null,
		},
		content: {
			title: __( 'Website visits by channel', 'chartquill' ),
			summary: __(
				'Search accounts for the largest share of website visits.',
				'chartquill'
			),
			source: __( 'Sample data', 'chartquill' ),
			unit: '',
		},
		presentation: {
			showGrid: false,
			showValues: true,
		},
		appearance: {
			colorMode: 'series',
			palette: 'chartquill-default',
		},
	} );
}

function isFamilyVariation( attributes, familyId ) {
	return attributes?.chartDocument?.recipe?.id === familyId;
}

export function registerChartVariations( newChartDefaults = {} ) {
	[
		[
			'vertical-bar',
			() => createBarDocument( 'vertical', 'single', newChartDefaults ),
		],
		[
			'horizontal-bar',
			() => createBarDocument( 'horizontal', 'single', newChartDefaults ),
		],
		[
			'grouped-vertical-bar',
			() => createBarDocument( 'vertical', 'grouped', newChartDefaults ),
		],
		[
			'grouped-horizontal-bar',
			() =>
				createBarDocument( 'horizontal', 'grouped', newChartDefaults ),
		],
		[
			'dot-plot',
			() => createBarDocument( 'horizontal', 'dot', newChartDefaults ),
		],
		[
			'lollipop-chart',
			() =>
				createBarDocument( 'horizontal', 'lollipop', newChartDefaults ),
		],
		[
			'funnel-chart',
			() => createBarDocument( 'horizontal', 'funnel', newChartDefaults ),
		],
		[ 'line', () => createLineDocument( newChartDefaults ) ],
		[ 'line-sparkline', () => createSparklineDocument( newChartDefaults ) ],
		[ 'scatter', () => createScatterDocument( newChartDefaults ) ],
		[ 'histogram', () => createHistogramDocument( newChartDefaults ) ],
		[ 'heatmap', () => createHeatmapDocument( newChartDefaults ) ],
		[
			'calendar-heatmap',
			() => createCalendarHeatmapDocument( newChartDefaults ),
		],
		[ 'pie', () => createPieDocument( newChartDefaults ) ],
	].forEach( ( [ subtypeId, factory ] ) =>
		registerChartSubtypeDocument( subtypeId, factory )
	);

	getChartFamilies().forEach( ( family ) => {
		const defaultSubtype = getChartSubtype( family.defaultSubtype );
		const initialDocument = defaultSubtype.createDocument();

		registerBlockVariation( 'chartquill/chart', {
			name: family.id,
			title: family.title,
			description: family.description,
			category: 'chartquill',
			icon: family.icon,
			isDefault: family.id === 'bar',
			scope: [ 'inserter', 'block' ],
			attributes: {
				chartSetupFamily: family.id,
				chartDocument: initialDocument,
			},
			example: {
				viewportWidth: 700,
			},
			isActive: ( attributes ) =>
				isFamilyVariation( attributes, family.id ),
		} );
	} );
}
