<?php
/**
 * Shared semantic renderer for the standalone Chart Data Table block.
 *
 * @package ChartQuill
 */

declare(strict_types=1);

namespace ChartQuill;

defined( 'ABSPATH' ) || exit;

/**
 * Normalizes table presentation state and renders accessible table markup.
 */
final class Chart_Table {
	/** Current standalone-table presentation schema. */
	public const PRESENTATION_SCHEMA_VERSION = 1;

	/** @var array<int, string> */
	private const STYLE_NAMES = array( 'minimal', 'grid', 'stripes' );


	/**
	 * Normalize the standalone block's versioned presentation state.
	 *
	 * @param mixed $value Candidate presentation value.
	 * @return array{schemaVersion: int, showCaption: bool, density: string}
	 */
	public static function normalize_presentation( $value ): array {
		$presentation = is_array( $value ) ? $value : array();

		return array(
			'schemaVersion' => self::PRESENTATION_SCHEMA_VERSION,
			'showCaption'   => isset( $presentation['showCaption'] ) && is_bool( $presentation['showCaption'] )
				? $presentation['showCaption']
				: true,
			'density'       => self::allowed_value(
				$presentation['density'] ?? null,
				array( 'comfortable', 'compact' ),
				'comfortable'
			),
		);
	}

	/**
	 * Read one supported native Block Style from a block class string.
	 */
	public static function style_name_from_class_name( string $class_name ): string {
		if ( 1 !== preg_match( '/(?:^|\s)is-style-([a-z0-9-]+)(?:\s|$)/', $class_name, $matches ) ) {
			return 'minimal';
		}

		$style_names = apply_filters( 'chartquill_data_table_style_names', self::STYLE_NAMES );
		$style_names = is_array( $style_names )
			? array_values(
				array_filter(
					$style_names,
					static fn ( $style_name ): bool => is_string( $style_name ) && 1 === preg_match( '/^[a-z0-9-]+$/', $style_name )
				)
			)
			: self::STYLE_NAMES;

		return self::allowed_value( $matches[1], $style_names, 'minimal' );
	}

	/**
	 * Render a normalized ChartDocument as a semantic table.
	 *
	 * @param array<string, mixed> $document ChartDocument value.
	 * @param array<string, mixed> $options Table content and presentation options.
	 */
	public static function render( array $document, array $options = array() ): string {
		$document = Chart_Document::normalize( $document );
		$content  = $document['content'];
		$title    = '' !== trim( $content['title'] ) ? $content['title'] : __( 'Untitled chart', 'chartquill' );
		$caption  = isset( $options['caption'] ) && is_string( $options['caption'] ) && '' !== trim( $options['caption'] )
			? trim( $options['caption'] )
			: sprintf(
				/* translators: %s: chart title. */
				__( 'Data table for %s', 'chartquill' ),
				$title
			);
		$presentation  = self::normalize_presentation( $options['presentation'] ?? array() );
		$caption_class = $presentation['showCaption'] ? 'chartquill-data-table__caption' : 'screen-reader-text';
		$table_classes = 'chartquill-data-table chartquill-data-table--' . $presentation['density'];

		ob_start();
		?>
		<div class="chartquill-data-table__scroll">
			<table class="<?php echo esc_attr( $table_classes ); ?>">
				<caption class="<?php echo esc_attr( $caption_class ); ?>"><?php echo esc_html( $caption ); ?></caption>
				<thead>
					<tr>
						<?php foreach ( $document['data']['columns'] as $column ) : ?>
							<?php
							$column_label = $column['label'];

							if ( $column['id'] === $document['encoding']['y'] && '' !== trim( $content['unit'] ) ) {
								$column_label .= ' (' . $content['unit'] . ')';
							}
							?>
							<th scope="col"><?php echo esc_html( $column_label ); ?></th>
						<?php endforeach; ?>
					</tr>
				</thead>
				<tbody>
					<?php foreach ( $document['data']['rows'] as $row ) : ?>
						<tr>
							<?php foreach ( $document['data']['columns'] as $column ) : ?>
								<?php
								$cell          = $row[ $column['id'] ] ?? '';
								$cell_text     = is_scalar( $cell ) ? (string) $cell : '';
								$is_row_header = $column['id'] === $document['encoding']['x'];
								?>
								<?php if ( $is_row_header ) : ?>
									<th scope="row"><?php echo esc_html( $cell_text ); ?></th>
								<?php else : ?>
									<td><?php echo esc_html( $cell_text ); ?></td>
								<?php endif; ?>
							<?php endforeach; ?>
						</tr>
					<?php endforeach; ?>
				</tbody>
			</table>
		</div>
		<?php
		$output = ob_get_clean();

		return is_string( $output ) ? $output : '';
	}

	/**
	 * Keep a string inside a small presentation allowlist.
	 *
	 * @param mixed              $value Candidate value.
	 * @param array<int, string> $allowed Allowed values.
	 * @param string             $fallback Fallback value.
	 */
	private static function allowed_value( $value, array $allowed, string $fallback ): string {
		return is_string( $value ) && in_array( $value, $allowed, true ) ? $value : $fallback;
	}
}
