const iconProps = {
	viewBox: '0 0 24 24',
	width: 24,
	height: 24,
	fill: 'currentColor',
	'aria-hidden': true,
	focusable: false,
};

export const verticalBarIcon = (
	<svg { ...iconProps }>
		<path d="M4 20V11h4v9H4Zm6 0V4h4v16h-4Zm6 0V7h4v13h-4Z" />
	</svg>
);

export const horizontalBarIcon = (
	<svg { ...iconProps }>
		<path d="M4 5h11v4H4V5Zm0 6h16v4H4v-4Zm0 6h8v4H4v-4Z" />
	</svg>
);

export const groupedVerticalBarIcon = (
	<svg { ...iconProps }>
		<path d="M3 20v-8h3v8H3Zm4 0V7h3v13H7Zm4 0V4h3v16h-3Zm4 0v-9h3v9h-3Zm4 0V6h3v14h-3Z" />
	</svg>
);

export const groupedHorizontalBarIcon = (
	<svg { ...iconProps }>
		<path d="M3 4h12v3H3V4Zm0 4h17v3H3V8Zm0 5h9v3H3v-3Zm0 4h14v3H3v-3Z" />
	</svg>
);

export const dotPlotIcon = (
	<svg { ...iconProps }>
		<path d="M3 4h2v16H3V4Zm2 3h6v1H5V7Zm0 5h11v1H5v-1Zm0 5h8v1H5v-1Z" />
		<circle cx="11" cy="7.5" r="2" />
		<circle cx="16" cy="12.5" r="2" />
		<circle cx="13" cy="17.5" r="2" />
	</svg>
);

export const lollipopChartIcon = (
	<svg { ...iconProps }>
		<path d="M3 4h2v16H3V4Zm2 3h10v1H5V7Zm0 5h15v1H5v-1Zm0 5h12v1H5v-1Z" />
		<circle cx="15" cy="7.5" r="2" />
		<circle cx="20" cy="12.5" r="2" />
		<circle cx="17" cy="17.5" r="2" />
	</svg>
);

export const funnelChartIcon = (
	<svg { ...iconProps }>
		<path d="M3 3h18v4H3V3Zm2 6h14v4H5V9Zm3 6h8v4H8v-4Zm3 6h2v1h-2v-1Z" />
	</svg>
);

export const dumbbellChartIcon = (
	<svg { ...iconProps }>
		<path
			d="M5 6h14v2H5V6Zm0 5h10v2H5v-2Zm0 5h12v2H5v-2Z"
			fillOpacity="0.35"
		/>
		<circle cx="5" cy="7" r="2" />
		<circle cx="19" cy="7" r="2" />
		<circle cx="5" cy="12" r="2" />
		<circle cx="15" cy="12" r="2" />
		<circle cx="5" cy="17" r="2" />
		<circle cx="17" cy="17" r="2" />
	</svg>
);

export const bulletChartIcon = (
	<svg { ...iconProps }>
		<path
			d="M3 5h18v4H3V5Zm0 5h14v4H3v-4Zm0 5h10v4H3v-4Z"
			fillOpacity="0.28"
		/>
		<path d="M3 6h12v2H3V6Zm0 5h9v2H3v-2Zm0 5h7v2H3v-2Z" />
		<path d="M17 4h1v6h-1V4Zm-2 5h1v6h-1V9Zm-3 5h1v6h-1v-6Z" />
	</svg>
);

export const lineChartIcon = (
	<svg { ...iconProps }>
		<path d="M4 3v17h17v-2H6V3H4Z" />
		<path
			d="m7 15 4-5 3 3 5-7"
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="2"
		/>
		<circle cx="7" cy="15" r="1.25" />
		<circle cx="11" cy="10" r="1.25" />
		<circle cx="14" cy="13" r="1.25" />
		<circle cx="19" cy="6" r="1.25" />
	</svg>
);

export const sparklineIcon = (
	<svg { ...iconProps }>
		<path
			d="m2 17 3-4 3 2 4-7 3 3 3-6 4 2"
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="2"
		/>
	</svg>
);

export const smallMultiplesIcon = (
	<svg { ...iconProps }>
		<path
			d="M3 4h8v7H3V4Zm10 0h8v7h-8V4ZM3 13h8v7H3v-7Zm10 0h8v7h-8v-7Z"
			fillOpacity="0.2"
		/>
		<path
			d="m4 9 2-2 2 1 2-3m4 4 2-3 2 1 2-2M4 18l2-3 2 2 2-3m4 3 2-2 2 1 2-3"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.5"
		/>
	</svg>
);

export const slopeChartIcon = (
	<svg { ...iconProps }>
		<path
			d="M5 4v16M19 4v16"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.5"
		/>
		<path
			d="m5 16 14-9M5 8l14 7"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
		/>
		<circle cx="5" cy="16" r="1.75" />
		<circle cx="19" cy="7" r="1.75" />
		<circle cx="5" cy="8" r="1.75" />
		<circle cx="19" cy="15" r="1.75" />
	</svg>
);

export const scatterPlotIcon = (
	<svg { ...iconProps }>
		<path d="M4 3v17h17v-2H6V3H4Z" />
		<circle cx="9" cy="14" r="1.75" />
		<circle cx="12" cy="10" r="1.75" />
		<circle cx="15.5" cy="13" r="1.75" />
		<circle cx="18.5" cy="6.5" r="1.75" />
	</svg>
);

export const pieChartIcon = (
	<svg { ...iconProps }>
		<path d="M10.75 2.1A9 9 0 1 0 21.9 13.25h-11.15V2.1Z" />
		<path d="M13.25 2.1v8.65h8.65a9.02 9.02 0 0 0-8.65-8.65Z" />
	</svg>
);

export const histogramIcon = (
	<svg { ...iconProps }>
		<path d="M4 20V3h2v15h15v2H4Z" />
		<path d="M7 17v-4h3v4H7Zm4 0V7h3v10h-3Zm4 0v-8h3v8h-3Zm4 0v-3h2v3h-2Z" />
	</svg>
);

export const heatmapIcon = (
	<svg { ...iconProps }>
		<path d="M3 3h5v5H3V3Zm6.5 0h5v5h-5V3ZM16 3h5v5h-5V3ZM3 9.5h5v5H3v-5Zm6.5 0h5v5h-5v-5Zm6.5 0h5v5h-5v-5ZM3 16h5v5H3v-5Zm6.5 0h5v5h-5v-5Zm6.5 0h5v5h-5v-5Z" />
		<path d="M9.5 9.5h5v5h-5v-5ZM16 3h5v5h-5V3Z" fillOpacity="0.45" />
	</svg>
);

export const calendarHeatmapIcon = (
	<svg { ...iconProps }>
		<path d="M4 3h2v2h12V3h2v18H4V3Zm2 4v3h3V7H6Zm5 0v3h3V7h-3Zm5 0v3h2V7h-2ZM6 12v3h3v-3H6Zm5 0v3h3v-3h-3Zm5 0v3h2v-3h-2ZM6 17v2h3v-2H6Zm5 0v2h3v-2h-3Z" />
		<path d="M16 12h2v3h-2v-3ZM11 7h3v3h-3V7Z" fillOpacity="0.45" />
	</svg>
);

export const boxPlotIcon = (
	<svg { ...iconProps }>
		<path d="M4 3v17h17v-2H6V3H4Zm7 3h2v3h4v6h-4v3h-2v-3H7V9h4V6Zm-2 5v2h6v-2H9Z" />
	</svg>
);

export const bubbleChartIcon = (
	<svg { ...iconProps }>
		<path d="M4 3v17h17v-2H6V3H4Z" />
		<circle cx="10" cy="14" r="3" />
		<circle cx="15.5" cy="9" r="4" fillOpacity="0.65" />
		<circle cx="19" cy="15.5" r="2" fillOpacity="0.45" />
	</svg>
);

export const divergingBarIcon = (
	<svg { ...iconProps }>
		<path d="M11 3h2v18h-2V3ZM3 5h8v4H3V5Zm10 0h6v4h-6V5ZM6 11h5v4H6v-4Zm7 0h8v4h-8v-4ZM4 17h7v4H4v-4Zm9 0h4v4h-4v-4Z" />
	</svg>
);

export const waterfallIcon = (
	<svg { ...iconProps }>
		<path d="M3 3h2v17h16v2H3V3Zm3 4h4v6H6V7Zm5 3h4v6h-4v-6Zm5-5h4v8h-4V5Z" />
		<path d="M10 12h1v1h-1v-1Zm5 3h1v1h-1v-1Z" fillOpacity="0.45" />
	</svg>
);

const outlineIconProps = {
	...iconProps,
	fill: 'none',
	stroke: 'currentColor',
	strokeWidth: 1.75,
	strokeLinecap: 'round',
	strokeLinejoin: 'round',
};

export const stackedVerticalBarIcon = (
	<svg { ...outlineIconProps }>
		<path d="M3.5 20.5h17" />
		<path d="M5 20V9h4v11H5Zm0-6h4M11 20V4h4v16h-4Zm0-9h4M17 20v-8h4v8h-4Zm0-4h4" />
	</svg>
);

export const stackedHorizontalBarIcon = (
	<svg { ...outlineIconProps }>
		<path d="M3.5 3.5v17" />
		<path d="M4 5h12v4H4V5Zm6 0v4M4 11h17v4H4v-4Zm9 0v4M4 17h9v4H4v-4Zm5 0v4" />
	</svg>
);

export const areaChartIcon = (
	<svg { ...outlineIconProps }>
		<path d="M3.5 20.5h17" />
		<path
			d="m4 17 4-5 4 2 4-7 4 3v10H4v-3Z"
			fill="currentColor"
			fillOpacity="0.24"
		/>
		<path d="m4 17 4-5 4 2 4-7 4 3" />
	</svg>
);

export const scatterTrendLineIcon = (
	<svg { ...outlineIconProps }>
		<path d="M4.5 17.5 19.5 5.5" strokeWidth="2" />
		<circle cx="6" cy="15" r="1.45" fill="currentColor" stroke="none" />
		<circle cx="9.5" cy="17.5" r="1.45" fill="currentColor" stroke="none" />
		<circle cx="13" cy="10.5" r="1.45" fill="currentColor" stroke="none" />
		<circle cx="18.5" cy="8.5" r="1.45" fill="currentColor" stroke="none" />
	</svg>
);

export const donutChartIcon = (
	<svg { ...outlineIconProps }>
		<path
			d="M12 3a9 9 0 1 1-9 9 9 9 0 0 1 9-9Zm0 5a4 4 0 1 0 4 4 4 4 0 0 0-4-4Z"
			fill="currentColor"
			stroke="none"
		/>
		<path d="M12 3v5M19.8 7.5l-4.3 2.5" />
	</svg>
);
