<?php
/**
 * Server-side renderer for the Chart block.
 *
 * @package ChartQuill
 */

defined( 'ABSPATH' ) || exit;

/**
 * Block attributes supplied by WordPress.
 *
 * @var array<string, mixed> $attributes
 */
$chartquill_document_value = isset( $attributes['chartDocument'] ) && is_array( $attributes['chartDocument'] )
	? $attributes['chartDocument']
	: array();
$chartquill_tag_value      = isset( $attributes['chartTag'] ) && is_string( $attributes['chartTag'] )
	? strtolower( trim( $attributes['chartTag'] ) )
	: '';
$chartquill_tag_value      = preg_replace( '/[^a-z0-9-]+/', '-', $chartquill_tag_value );
$chartquill_tag_value      = is_string( $chartquill_tag_value ) ? substr( trim( $chartquill_tag_value, '-' ), 0, 64 ) : '';
$chartquill_wrapper_extra  = array( 'class' => 'chartquill-chart' );

if ( '' !== $chartquill_tag_value ) {
	$chartquill_wrapper_extra['data-chartquill-tag'] = $chartquill_tag_value;
}

$chartquill_wrapper_attributes = get_block_wrapper_attributes(
	$chartquill_wrapper_extra
);

if ( ! \ChartQuill\Chart_Document::is_supported( $chartquill_document_value ) ) {
	?>
	<p
		<?php
		// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Generated and escaped by get_block_wrapper_attributes().
		echo $chartquill_wrapper_attributes;
		?>
	>
		<?php esc_html_e( 'This chart requires a newer version of ChartQuill.', 'chartquill' ); ?>
	</p>
	<?php
	return;
}

$chartquill_document                     = \ChartQuill\Chart_Document::normalize( $chartquill_document_value );
$chartquill_content                      = $chartquill_document['content'];
$chartquill_title                        = '' !== trim( $chartquill_content['title'] )
	? $chartquill_content['title']
	: __( 'Untitled chart', 'chartquill' );
$chartquill_title_id                     = wp_unique_id( 'chartquill-chart-title-' );
$chartquill_summary_id                   = '' !== trim( $chartquill_content['summary'] )
	? wp_unique_id( 'chartquill-chart-summary-' )
	: '';
$chartquill_document['content']['title'] = $chartquill_title;
$chartquill_json                         = wp_json_encode(
	$chartquill_document,
	JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
);

if ( ! is_string( $chartquill_json ) ) {
	return;
}

?>
<figure
	<?php
	// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Generated and escaped by get_block_wrapper_attributes().
	echo $chartquill_wrapper_attributes;
	?>
	aria-labelledby="<?php echo esc_attr( $chartquill_title_id ); ?>"
	<?php if ( '' !== $chartquill_summary_id ) : ?>
		aria-describedby="<?php echo esc_attr( $chartquill_summary_id ); ?>"
	<?php endif; ?>
>
	<figcaption class="chartquill-chart__header">
		<span class="chartquill-chart__title" id="<?php echo esc_attr( $chartquill_title_id ); ?>">
			<?php echo esc_html( $chartquill_title ); ?>
		</span>
		<?php if ( '' !== trim( $chartquill_content['summary'] ) ) : ?>
			<p class="chartquill-chart__summary" id="<?php echo esc_attr( $chartquill_summary_id ); ?>">
				<?php echo esc_html( $chartquill_content['summary'] ); ?>
			</p>
		<?php endif; ?>
	</figcaption>
	<?php do_action( 'chartquill_before_chart_plot', $chartquill_document ); ?>

	<div
		class="chartquill-chart__plot"
		<?php if ( ( 'line' === $chartquill_document['recipe']['id'] && 'sparkline' === $chartquill_document['recipe']['options']['mode'] ) || true === ( $chartquill_document['recipe']['options']['compact'] ?? false ) ) : ?>
			data-chartquill-compact="sparkline"
		<?php endif; ?>
	></div>

	<?php if ( '' !== trim( $chartquill_content['source'] ) ) : ?>
		<p class="chartquill-chart__source">
			<?php esc_html_e( 'Source:', 'chartquill' ); ?>
			<?php echo esc_html( $chartquill_content['source'] ); ?>
		</p>
	<?php endif; ?>

	<?php
	/**
	 * Render entitled additions without coupling common output to premium code.
	 *
	 * @param array<string, mixed> $chartquill_document Normalized ChartDocument.
	 */
	do_action( 'chartquill_after_chart', $chartquill_document );
	?>

	<script class="chartquill-chart__document" type="application/json">
	<?php
		// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON_HEX flags prevent closing the script element or injecting markup.
		echo $chartquill_json;
	?>
	</script>
</figure>
