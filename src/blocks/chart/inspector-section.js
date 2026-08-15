export default function InspectorSection( {
	children,
	isFirst = false,
	title,
} ) {
	const className = [
		'chartquill-editor-control-section',
		isFirst && 'chartquill-editor-control-section--first',
	]
		.filter( Boolean )
		.join( ' ' );

	return (
		<section className={ className }>
			<h3 className="chartquill-editor-control-section__title">
				{ title }
			</h3>
			{ children }
		</section>
	);
}
