const previewProps = {
	viewBox: '0 0 640 320',
	width: 640,
	height: 320,
	preserveAspectRatio: 'xMidYMid meet',
	'aria-hidden': true,
	focusable: false,
};

const colors = {
	blue: '#167a8b',
	green: '#52765e',
	orange: '#db4b0c',
	purple: '#6f4bb8',
	gold: '#d7a229',
	ink: '#1d201d',
	grid: '#dfe3df',
	paper: '#fcfbf7',
};

// WordPress themes and editor styles sometimes apply a global SVG fill.
// Keep open preview geometry explicitly unfilled so it can never close into
// the large black polygons seen in the inserter.
const noFillStyle = { fill: 'none' };

function Frame( { children, radial = false } ) {
	return (
		<svg { ...previewProps }>
			<rect
				x="8"
				y="8"
				width="624"
				height="304"
				rx="18"
				fill={ colors.paper }
				stroke={ colors.grid }
				strokeWidth="2"
			/>
			{ ! radial && (
				<g
					fill="none"
					style={ noFillStyle }
					stroke={ colors.grid }
					strokeWidth="2"
				>
					<path d="M76 54v220h512" stroke={ colors.ink } />
					<path d="M76 98h512M76 142h512M76 186h512M76 230h512" />
				</g>
			) }
			{ children }
		</svg>
	);
}

function BarPreview() {
	return (
		<Frame>
			<g>
				<rect
					x="112"
					y="174"
					width="64"
					height="100"
					rx="7"
					fill={ colors.blue }
				/>
				<rect
					x="204"
					y="118"
					width="64"
					height="156"
					rx="7"
					fill={ colors.green }
				/>
				<rect
					x="296"
					y="74"
					width="64"
					height="200"
					rx="7"
					fill={ colors.orange }
				/>
				<rect
					x="388"
					y="138"
					width="64"
					height="136"
					rx="7"
					fill={ colors.purple }
				/>
				<rect
					x="480"
					y="96"
					width="64"
					height="178"
					rx="7"
					fill={ colors.gold }
				/>
			</g>
		</Frame>
	);
}

function LinePreview() {
	return (
		<Frame>
			<polyline
				points="78,232 178,204 278,126 378,150 478,82 584,106"
				fill="none"
				style={ noFillStyle }
				stroke={ colors.blue }
				strokeWidth="10"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<polyline
				points="78,250 178,224 278,198 378,122 478,158 584,74"
				fill="none"
				style={ noFillStyle }
				stroke={ colors.orange }
				strokeWidth="8"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<g fill={ colors.paper } strokeWidth="6">
				<circle cx="178" cy="204" r="8" stroke={ colors.blue } />
				<circle cx="378" cy="150" r="8" stroke={ colors.blue } />
				<circle cx="478" cy="158" r="8" stroke={ colors.orange } />
				<circle cx="584" cy="74" r="8" stroke={ colors.orange } />
			</g>
		</Frame>
	);
}

function ScatterPreview() {
	const points = [
		[ 112, 236, colors.blue, 11 ],
		[ 154, 218, colors.green, 14 ],
		[ 196, 194, colors.orange, 10 ],
		[ 238, 208, colors.blue, 13 ],
		[ 282, 164, colors.purple, 15 ],
		[ 326, 176, colors.green, 11 ],
		[ 368, 128, colors.orange, 14 ],
		[ 414, 146, colors.blue, 10 ],
		[ 462, 92, colors.gold, 16 ],
		[ 510, 110, colors.purple, 12 ],
		[ 554, 68, colors.green, 14 ],
	];

	return (
		<Frame>
			<path
				d="M96 246 564 62"
				fill="none"
				style={ noFillStyle }
				stroke={ colors.ink }
				strokeWidth="5"
				strokeDasharray="12 9"
				opacity="0.72"
			/>
			{ points.map( ( [ cx, cy, fill, r ] ) => (
				<circle
					key={ `${ cx }-${ cy }` }
					cx={ cx }
					cy={ cy }
					r={ r }
					fill={ fill }
					stroke={ colors.paper }
					strokeWidth="4"
				/>
			) ) }
		</Frame>
	);
}

function HistogramPreview() {
	const heights = [ 28, 60, 108, 168, 204, 178, 126, 74, 38 ];

	return (
		<Frame>
			{ heights.map( ( height, index ) => (
				<rect
					key={ height + index }
					x={ 100 + index * 52 }
					y={ 274 - height }
					width="48"
					height={ height }
					rx="4"
					fill={ index > 5 ? colors.green : colors.blue }
					opacity={ 0.72 + index * 0.025 }
				/>
			) ) }
		</Frame>
	);
}

function HeatmapPreview() {
	const fills = [
		colors.blue,
		colors.green,
		colors.gold,
		colors.orange,
		colors.purple,
	];

	return (
		<Frame radial>
			<g transform="translate(92 44)">
				{ Array.from( { length: 5 }, ( _, row ) =>
					Array.from( { length: 7 }, ( __, column ) => (
						<rect
							key={ `${ row }-${ column }` }
							x={ column * 66 }
							y={ row * 48 }
							width="58"
							height="40"
							rx="7"
							fill={
								fills[ ( row * 3 + column ) % fills.length ]
							}
							opacity={ 0.48 + ( ( row + column ) % 4 ) * 0.16 }
						/>
					) )
				) }
			</g>
		</Frame>
	);
}

function PiePreview() {
	return (
		<Frame radial>
			<g
				transform="rotate(-90 320 160)"
				fill="none"
				style={ noFillStyle }
				strokeWidth="96"
			>
				<circle
					cx="320"
					cy="160"
					r="92"
					stroke={ colors.blue }
					strokeDasharray="252 578"
				/>
				<circle
					cx="320"
					cy="160"
					r="92"
					stroke={ colors.orange }
					strokeDasharray="168 578"
					strokeDashoffset="-252"
				/>
				<circle
					cx="320"
					cy="160"
					r="92"
					stroke={ colors.green }
					strokeDasharray="104 578"
					strokeDashoffset="-420"
				/>
				<circle
					cx="320"
					cy="160"
					r="92"
					stroke={ colors.gold }
					strokeDasharray="54 578"
					strokeDashoffset="-524"
				/>
			</g>
			<circle cx="320" cy="160" r="38" fill={ colors.paper } />
		</Frame>
	);
}

export default function ChartFamilyPreview( { familyId } ) {
	switch ( familyId ) {
		case 'line':
			return <LinePreview />;
		case 'scatter':
			return <ScatterPreview />;
		case 'histogram':
			return <HistogramPreview />;
		case 'heatmap':
			return <HeatmapPreview />;
		case 'pie':
			return <PiePreview />;
		default:
			return <BarPreview />;
	}
}
