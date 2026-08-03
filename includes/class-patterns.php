<?php
/**
 * Opt-in starter patterns for ChartQuill.
 *
 * @package ChartQuill
 */

declare(strict_types=1);

namespace ChartQuill;

defined( 'ABSPATH' ) || exit;

/**
 * Registers examples without creating posts or changing site content.
 */
final class Patterns {
	/** Register the shared category and Free starter layouts. */
	public static function register(): void {
		if ( ! function_exists( 'register_block_pattern' ) ) {
			return;
		}

		register_block_pattern_category(
			'chartquill',
			array( 'label' => __( 'ChartQuill', 'chartquill' ) )
		);

		$report                            = Chart_Document::get_default();
		$report['recipe']['options']       = array(
			'orientation' => 'vertical',
			'mode'        => 'grouped',
		);
		$report['data']                    = array(
			'columns' => array(
				array(
					'id'    => 'quarter',
					'label' => __( 'Quarter', 'chartquill' ),
					'type'  => 'string',
				),
				array(
					'id'    => 'channel',
					'label' => __( 'Channel', 'chartquill' ),
					'type'  => 'string',
				),
				array(
					'id'    => 'requests',
					'label' => __( 'Requests', 'chartquill' ),
					'type'  => 'number',
				),
			),
			'rows'    => array(
				array(
					'quarter'  => 'Q1',
					'channel'  => __( 'Email', 'chartquill' ),
					'requests' => 38,
				),
				array(
					'quarter'  => 'Q1',
					'channel'  => __( 'Chat', 'chartquill' ),
					'requests' => 29,
				),
				array(
					'quarter'  => 'Q2',
					'channel'  => __( 'Email', 'chartquill' ),
					'requests' => 42,
				),
				array(
					'quarter'  => 'Q2',
					'channel'  => __( 'Chat', 'chartquill' ),
					'requests' => 45,
				),
				array(
					'quarter'  => 'Q3',
					'channel'  => __( 'Email', 'chartquill' ),
					'requests' => 47,
				),
				array(
					'quarter'  => 'Q3',
					'channel'  => __( 'Chat', 'chartquill' ),
					'requests' => 61,
				),
			),
		);
		$report['encoding']                = array(
			'x'      => 'quarter',
			'y'      => 'requests',
			'series' => 'channel',
		);
		$report['content']                 = array(
			'title'    => __( 'Support requests by channel', 'chartquill' ),
			'summary'  => __( 'Chat requests overtook email in Q2 and widened the gap in Q3.', 'chartquill' ),
			'source'   => __( 'Example dataset — replace before publishing', 'chartquill' ),
			'unit'     => __( 'requests', 'chartquill' ),
			'isSample' => false,
		);
		$report['appearance']['colorMode'] = 'series';
		$report_tag                        = 'support-requests-by-channel';

		register_block_pattern(
			'chartquill/chart-story-with-table',
			array(
				'title'         => __( 'Editorial chart story', 'chartquill' ),
				'description'   => __( 'A realistic grouped chart story with written context and a separately styled accessible data table.', 'chartquill' ),
				'categories'    => array( 'chartquill' ),
				'keywords'      => array(
					__( 'chart', 'chartquill' ),
					__( 'report', 'chartquill' ),
					__( 'data table', 'chartquill' ),
				),
				'viewportWidth' => 1200,
				'content'       => self::heading_markup( __( 'Support demand is shifting to chat', 'chartquill' ) )
					. self::paragraph_markup( __( 'This example pairs a written takeaway with a grouped chart and a separately placed table. Replace the example values and source before publishing.', 'chartquill' ) )
					. self::chart_markup( $report, $report_tag )
					. self::data_table_markup( $report, $report_tag, 'stripes', 'compact' ),
			)
		);

		$trend                            = Chart_Document::get_default();
		$trend['recipe']                  = array(
			'id'      => 'line',
			'version' => 1,
			'options' => array(
				'mode'       => 'line',
				'xScale'     => 'auto',
				'showPoints' => true,
			),
		);
		$trend['data']                    = array(
			'columns' => array(
				array(
					'id'    => 'month',
					'label' => __( 'Month', 'chartquill' ),
					'type'  => 'string',
				),
				array(
					'id'    => 'source',
					'label' => __( 'Source', 'chartquill' ),
					'type'  => 'string',
				),
				array(
					'id'    => 'signups',
					'label' => __( 'Sign-ups', 'chartquill' ),
					'type'  => 'number',
				),
			),
			'rows'    => array(
				array(
					'month'   => __( 'January', 'chartquill' ),
					'source'  => __( 'Organic', 'chartquill' ),
					'signups' => 32,
				),
				array(
					'month'   => __( 'January', 'chartquill' ),
					'source'  => __( 'Campaign', 'chartquill' ),
					'signups' => 21,
				),
				array(
					'month'   => __( 'February', 'chartquill' ),
					'source'  => __( 'Organic', 'chartquill' ),
					'signups' => 44,
				),
				array(
					'month'   => __( 'February', 'chartquill' ),
					'source'  => __( 'Campaign', 'chartquill' ),
					'signups' => 28,
				),
				array(
					'month'   => __( 'March', 'chartquill' ),
					'source'  => __( 'Organic', 'chartquill' ),
					'signups' => 52,
				),
				array(
					'month'   => __( 'March', 'chartquill' ),
					'source'  => __( 'Campaign', 'chartquill' ),
					'signups' => 39,
				),
			),
		);
		$trend['encoding']                = array(
			'x'      => 'month',
			'y'      => 'signups',
			'series' => 'source',
		);
		$trend['content']                 = array(
			'title'    => __( 'Monthly newsletter sign-ups', 'chartquill' ),
			'summary'  => __( 'Both sources grew, while organic sign-ups remained the larger contributor.', 'chartquill' ),
			'source'   => __( 'Example dataset — replace before publishing', 'chartquill' ),
			'unit'     => __( 'people', 'chartquill' ),
			'isSample' => false,
		);
		$trend['appearance']['colorMode'] = 'series';

		register_block_pattern(
			'chartquill/compact-chart-story',
			array(
				'title'         => __( 'Compact trend story', 'chartquill' ),
				'description'   => __( 'A screenshot-ready two-series line chart with concise context and a compact accessible data table.', 'chartquill' ),
				'categories'    => array( 'chartquill' ),
				'keywords'      => array(
					__( 'line chart', 'chartquill' ),
					__( 'trend', 'chartquill' ),
					__( 'newsletter', 'chartquill' ),
				),
				'viewportWidth' => 1000,
				'content'       => self::heading_markup( __( 'Newsletter audience growth', 'chartquill' ) )
					. self::paragraph_markup( __( 'Use this compact layout when the chart and its written takeaway should stay together. Replace all example content before publishing.', 'chartquill' ) )
					. self::chart_markup( $trend, 'monthly-newsletter-signups' )
					. self::data_table_markup( $trend, 'monthly-newsletter-signups', 'minimal', 'compact' ),
			)
		);
	}

	/**
	 * Serialize a Chart block for a pattern.
	 *
	 * @param array<string, mixed> $document ChartDocument.
	 * @param string               $chart_tag Readable post-scoped tag.
	 */
	public static function chart_markup( array $document, string $chart_tag ): string {
		return self::dynamic_block_markup(
			'chartquill/chart',
			array(
				'chartTag'      => $chart_tag,
				'chartDocument' => $document,
			)
		);
	}

	/**
	 * Serialize a linked Chart Data Table block for a pattern.
	 *
	 * @param array<string, mixed> $document ChartDocument snapshot.
	 * @param string               $chart_tag Source tag.
	 * @param string               $style_name Native Block Style name.
	 * @param string               $density Table density.
	 */
	public static function data_table_markup(
		array $document,
		string $chart_tag,
		string $style_name = 'minimal',
		string $density = 'comfortable'
	): string {
		$allowed_styles = array( 'minimal', 'grid', 'stripes', 'editorial', 'report' );
		$style_name     = in_array( $style_name, $allowed_styles, true ) ? $style_name : 'minimal';
		$density        = in_array( $density, array( 'comfortable', 'compact' ), true ) ? $density : 'comfortable';
		$attributes     = array(
			'chartTag'              => $chart_tag,
			'chartDocumentSnapshot' => $document,
			'caption'               => sprintf(
				/* translators: %s: chart title. */
				__( 'Data table for %s', 'chartquill' ),
				$document['content']['title']
			),
			'presentation'          => array(
				'schemaVersion' => Chart_Table::PRESENTATION_SCHEMA_VERSION,
				'showCaption'   => true,
				'density'       => $density,
			),
		);

		if ( 'minimal' !== $style_name ) {
			$attributes['className'] = 'is-style-' . $style_name;
		}

		return self::dynamic_block_markup( 'chartquill/data-table', $attributes );
	}

	/**
	 * Serialize one dynamic block comment.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 */
	private static function dynamic_block_markup( string $name, array $attributes ): string {
		$json = wp_json_encode( $attributes, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT );

		return is_string( $json )
			? '<!-- wp:' . $name . ' ' . $json . ' /-->'
			: '';
	}

	/** Create safe core Heading pattern markup. */
	private static function heading_markup( string $text ): string {
		return '<!-- wp:heading --><h2 class="wp-block-heading">' . esc_html( $text ) . '</h2><!-- /wp:heading -->';
	}

	/** Create safe core Paragraph pattern markup. */
	private static function paragraph_markup( string $text ): string {
		return '<!-- wp:paragraph --><p>' . esc_html( $text ) . '</p><!-- /wp:paragraph -->';
	}
}
