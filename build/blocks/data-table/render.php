<?php
/**
 * Server-side renderer for the standalone Chart Data Table block.
 *
 * @package ChartQuill
 */

defined( 'ABSPATH' ) || exit;

/**
 * Block attributes supplied by WordPress.
 *
 * @var array<string, mixed> $attributes
 */
$chartquill_snapshot = isset( $attributes['chartDocumentSnapshot'] ) && is_array( $attributes['chartDocumentSnapshot'] )
	? $attributes['chartDocumentSnapshot']
	: array();

if ( array() === $chartquill_snapshot ) {
	return;
}

$chartquill_class_name   = isset( $attributes['className'] ) && is_string( $attributes['className'] )
	? $attributes['className']
	: '';
$chartquill_style_name   = \ChartQuill\Chart_Table::style_name_from_class_name( $chartquill_class_name );
$chartquill_presentation = \ChartQuill\Chart_Table::normalize_presentation( $attributes['presentation'] ?? array() );
$chartquill_classes      = array(
	'chartquill-data-table-block',
	'is-style-' . $chartquill_style_name,
	'chartquill-data-table--' . $chartquill_presentation['density'],
);


$chartquill_wrapper_attributes = get_block_wrapper_attributes(
	array( 'class' => implode( ' ', $chartquill_classes ) )
);

if ( ! \ChartQuill\Chart_Document::is_supported( $chartquill_snapshot ) ) {
	?>
	<p
		<?php
		// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Generated and escaped by get_block_wrapper_attributes().
		echo $chartquill_wrapper_attributes;
		?>
	>
		<?php esc_html_e( 'This data table requires a newer version of ChartQuill.', 'chartquill' ); ?>
	</p>
	<?php
	return;
}

$chartquill_table_options = array(
	'caption'      => isset( $attributes['caption'] ) && is_string( $attributes['caption'] ) ? $attributes['caption'] : '',
	'presentation' => $chartquill_presentation,
);

?>
<div
	<?php
	// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Generated and escaped by get_block_wrapper_attributes().
	echo $chartquill_wrapper_attributes;
	?>
>
	<?php
	// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Chart_Table escapes all document values and presentation attributes.
	echo \ChartQuill\Chart_Table::render( $chartquill_snapshot, $chartquill_table_options );
	?>
</div>
