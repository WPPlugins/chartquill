<?php
/**
 * ChartQuill settings page.
 *
 * @package ChartQuill
 */

declare(strict_types=1);

namespace ChartQuill;

defined( 'ABSPATH' ) || exit;

/**
 * Registers and renders the global defaults used for newly inserted charts.
 */
final class Settings_Page {
	/** Stable top-level menu slug shared with Freemius. */
	public const PAGE_SLUG = 'chartquill';

	/** Single option row reserved for extensible plugin settings. */
	public const OPTION_NAME = 'chartquill_settings';

	public const SETTINGS_GROUP = 'chartquill_settings_group';
	private const SECTION_ID    = 'chartquill_chart_defaults';

	/** Register the option, section, and fields with the Settings API. */
	public static function register_settings(): void {
		register_setting(
			self::SETTINGS_GROUP,
			self::OPTION_NAME,
			array(
				'type'              => 'array',
				'default'           => self::get_defaults(),
				'sanitize_callback' => array( self::class, 'sanitize_settings' ),
			)
		);

		add_settings_section(
			self::SECTION_ID,
			__( 'Chart defaults', 'chartquill' ),
			array( self::class, 'render_section' ),
			self::PAGE_SLUG
		);

		add_settings_field(
			'default_chart_color',
			__( 'Default chart colour', 'chartquill' ),
			array( self::class, 'render_default_chart_color_field' ),
			self::PAGE_SLUG,
			self::SECTION_ID
		);
	}

	/** Add the durable ChartQuill top-level menu and its Settings child. */
	public static function add_menu_page(): void {
		add_menu_page(
			__( 'ChartQuill Settings', 'chartquill' ),
			__( 'ChartQuill', 'chartquill' ),
			'manage_options',
			self::PAGE_SLUG,
			array( self::class, 'render_page' ),
			'dashicons-chart-bar'
		);

		add_submenu_page(
			self::PAGE_SLUG,
			__( 'ChartQuill Settings', 'chartquill' ),
			__( 'Settings', 'chartquill' ),
			'manage_options',
			self::PAGE_SLUG,
			array( self::class, 'render_page' )
		);
	}

	/** Load the standard WordPress colour picker only on ChartQuill settings. */
	public static function enqueue_assets( string $hook_suffix ): void {
		if ( 'toplevel_page_' . self::PAGE_SLUG !== $hook_suffix ) {
			return;
		}

		wp_enqueue_style( 'wp-color-picker' );
		wp_enqueue_script( 'wp-color-picker' );

		$initializer = <<<'JS'
jQuery( function( $ ) {
	$( '#chartquill-default-chart-color' ).wpColorPicker();
} );
JS;

		wp_add_inline_script( 'wp-color-picker', $initializer );
	}

	/**
	 * Whitelist and normalize submitted settings.
	 *
	 * @param mixed $value Submitted option value.
	 * @return array{default_chart_color: string}
	 */
	public static function sanitize_settings( $value ): array {
		$settings = is_array( $value ) ? $value : array();

		return array(
			'default_chart_color' => self::normalize_default_chart_color(
				$settings['default_chart_color'] ?? ''
			),
		);
	}

	/**
	 * Return normalized saved settings.
	 *
	 * @return array{default_chart_color: string}
	 */
	public static function get_settings(): array {
		return self::sanitize_settings(
			get_option( self::OPTION_NAME, self::get_defaults() )
		);
	}

	/**
	 * Return the safe, non-secret settings consumed by editor bundles.
	 *
	 * These values seed only newly inserted blocks. They are never consulted by
	 * the renderer, so changing a global default cannot alter saved charts.
	 *
	 * @return array{newChartDefaults: array{color: string|null}}
	 */
	public static function get_editor_settings(): array {
		$settings = self::get_settings();

		return array(
			'newChartDefaults' => array(
				'color' => '' !== $settings['default_chart_color']
					? $settings['default_chart_color']
					: null,
			),
		);
	}

	/** Explain the scope of the defaults section. */
	public static function render_section(): void {
		echo '<p>' . esc_html__( 'Choose defaults for charts inserted after these settings are saved. Existing charts keep their saved settings.', 'chartquill' ) . '</p>';
	}

	/** Render the optional default chart colour. */
	public static function render_default_chart_color_field(): void {
		$settings = self::get_settings();
		$field_id = 'chartquill-default-chart-color';
		?>
		<input
			id="<?php echo esc_attr( $field_id ); ?>"
			name="<?php echo esc_attr( self::OPTION_NAME ); ?>[default_chart_color]"
			type="text"
			class="chartquill-color-field"
			value="<?php echo esc_attr( $settings['default_chart_color'] ); ?>"
			placeholder="#2271b1"
			pattern="#[0-9a-fA-F]{6}"
			maxlength="7"
			aria-describedby="<?php echo esc_attr( $field_id ); ?>-description"
		/>
		<p id="<?php echo esc_attr( $field_id ); ?>-description" class="description">
			<?php esc_html_e( 'Choose a colour for new charts, or clear it to inherit the theme colour. Authors can override it on each chart.', 'chartquill' ); ?>
		</p>
		<?php
	}

	/** Render the complete Settings API form. */
	public static function render_page(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'You do not have permission to manage these settings.', 'chartquill' ) );
		}
		?>
		<div class="wrap">
			<h1><?php echo esc_html( get_admin_page_title() ); ?></h1>
			<?php settings_errors(); ?>
			<form action="options.php" method="post">
				<?php
				settings_fields( self::SETTINGS_GROUP );
				do_settings_sections( self::PAGE_SLUG );
				submit_button();
				?>
			</form>
			<div class="card">
				<h2><?php esc_html_e( 'Example layouts', 'chartquill' ); ?></h2>
				<p><?php esc_html_e( 'ChartQuill includes editable examples with a chart and matching data table. To use one, create a page and choose ChartQuill from the editor’s Patterns tab.', 'chartquill' ); ?></p>
				<p>
					<a class="button button-secondary" href="<?php echo esc_url( admin_url( 'post-new.php?post_type=page' ) ); ?>">
						<?php esc_html_e( 'Create a page and view ChartQuill patterns', 'chartquill' ); ?>
					</a>
				</p>
			</div>
		</div>
		<?php
	}

	/**
	 * Canonical option defaults.
	 *
	 * @return array{default_chart_color: string}
	 */
	private static function get_defaults(): array {
		return array(
			'default_chart_color' => '',
		);
	}

	/**
	 * Normalize an optional six-digit hexadecimal colour.
	 *
	 * @param mixed $value Candidate setting value.
	 */
	private static function normalize_default_chart_color( $value ): string {
		if ( ! is_string( $value ) ) {
			return '';
		}

		$value = strtolower( trim( $value ) );
		return 1 === preg_match( '/^#[0-9a-f]{6}$/', $value ) ? $value : '';
	}
}
