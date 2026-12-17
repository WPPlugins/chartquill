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
final class Plugin_Settings {
	/** Stable settings submenu slug. */
	public const PAGE_SLUG = 'chartquill-settings';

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

	/** Add the Settings child to the durable ChartQuill top-level menu. */
	public static function add_menu_page(): void {
		add_submenu_page(
			Admin_Home::PAGE_SLUG,
			__( 'ChartQuill Settings', 'chartquill' ),
			__( 'Settings', 'chartquill' ),
			'manage_options',
			self::PAGE_SLUG,
			array( self::class, 'render_page' )
		);
		add_submenu_page(
			Admin_Home::PAGE_SLUG,
			__( 'ChartQuill New Features', 'chartquill' ),
			__( 'New Features', 'chartquill' ),
			'edit_posts',
			'chartquill-new-features',
			array( self::class, 'render_new_features' )
		);
		if ( ! Admin_Home::is_pro_active() ) {
			add_submenu_page(
				Admin_Home::PAGE_SLUG,
				__( 'ChartQuill Support Forum', 'chartquill' ),
				__( 'Support Forum', 'chartquill' ),
				'edit_posts',
				'https://wordpress.org/support/plugin/chartquill/'
			);
		}
	}

	/** Keep SDK and product links in the shared navigation order. */
	public static function order_menu(): void {
		global $submenu;
		if ( empty( $submenu[ Admin_Home::PAGE_SLUG ] ) ) {
			return;
		}
		$order = array_flip( array( Admin_Home::PAGE_SLUG, self::PAGE_SLUG, 'chartquill-new-features', 'chartquill-account', 'chartquill-contact', 'https://wordpress.org/support/plugin/chartquill', 'chartquill-pricing' ) );
		usort(
			$submenu[ Admin_Home::PAGE_SLUG ],
			static function ( array $left, array $right ) use ( $order ): int {
				return ( $order[ rtrim( $left[2], '/' ) ] ?? 99 ) <=> ( $order[ rtrim( $right[2], '/' ) ] ?? 99 );
			}
		);
	}

	/** Show the current release's useful additions without changing Home. */
	public static function render_new_features(): void {
		if ( ! current_user_can( 'edit_posts' ) ) {
			wp_die( esc_html__( 'You do not have permission to view this page.', 'chartquill' ) );
		}
		?>
		<div class="wrap chartquill-admin-page">
			<?php Admin_Home::render_header( __( 'ChartQuill New Features', 'chartquill' ) ); ?>
			<div class="card">
				<h2><?php esc_html_e( 'Keep the number beside its history', 'chartquill' ); ?></h2>
				<p><?php esc_html_e( 'Choose Line sparkline for a compact Free trend in a report or article. Exact values remain available through the keyboard- and touch-friendly value explorer.', 'chartquill' ); ?></p>
				<p><?php esc_html_e( 'Pro adds area, column, positive/negative, win/loss/draw, stacked-column, heat-strip and discrete-tick styles, plus compact progress and target bars and box plots. Optional latest values and period comparisons come from ordered chart data; compact boxes show distribution statistics instead.', 'chartquill' ); ?></p>
				<p><?php esc_html_e( 'For a mixed report, open Patterns in the editor and choose a ChartQuill Business, Finance or Activity snapshot. Replace the illustrative data before publishing.', 'chartquill' ); ?></p>
				<p><a class="button button-primary" href="<?php echo esc_url( Admin_Home::get_start_url( 'line' ) ); ?>"><?php esc_html_e( 'Start a compact trend', 'chartquill' ); ?></a></p>
			</div>
			<div class="card">
				<h2><?php esc_html_e( 'More ways to tell your story', 'chartquill' ); ?></h2>
				<p><?php esc_html_e( 'Use Funnel charts to show progress through a sequence, or Calendar heatmaps to reveal patterns across days. Both are available in Free.', 'chartquill' ); ?></p>
				<p><?php esc_html_e( 'Pro adds Dumbbell and Slope charts for before-and-after comparisons, Small multiples for aligned trends, and SVG and CSV downloads.', 'chartquill' ); ?></p>
				<p><a class="button button-primary" href="<?php echo esc_url( admin_url( 'admin.php?page=chartquill' ) ); ?>"><?php esc_html_e( 'Try an example', 'chartquill' ); ?></a></p>
			</div>
			<div class="card">
				<h2><?php esc_html_e( 'Settings and support', 'chartquill' ); ?></h2>
				<p><?php esc_html_e( 'Copy basic technical details for support or restore the default colour for new charts from Settings.', 'chartquill' ); ?></p>
				<p><a href="https://wpgoplugins.com/documentation/chartquill/changelog/" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'View the full changelog (opens in a new tab)', 'chartquill' ); ?></a></p>
				<p><a href="https://wpgoplugins.com/documentation/chartquill/" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Read the ChartQuill guide (opens in a new tab)', 'chartquill' ); ?></a></p>
			</div>
		</div>
		<?php
	}

	/** Return an explicit allowlist of non-sensitive diagnostic values. */
	public static function get_support_summary(): string {
		return implode(
			"\n",
			array(
				'ChartQuill: ' . CHARTQUILL_VERSION,
				'Edition: ' . ( Admin_Home::is_pro_active() ? 'Pro' : 'Free' ),
				'WordPress: ' . get_bloginfo( 'version' ),
				'PHP: ' . PHP_VERSION,
				'Locale: ' . get_locale(),
				'Environment: ' . wp_get_environment_type(),
				'Multisite: ' . ( is_multisite() ? 'Yes' : 'No' ),
			)
		);
	}

	/** Restore only new-chart defaults after explicit, nonce-protected confirmation. */
	public static function handle_reset(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'You do not have permission to manage these settings.', 'chartquill' ) );
		}
		check_admin_referer( 'chartquill_reset_defaults' );
		if ( ! isset( $_POST['chartquill_confirm_reset'] ) || '1' !== $_POST['chartquill_confirm_reset'] ) {
			wp_die( esc_html__( 'Confirm that you want to reset the default chart colour.', 'chartquill' ) );
		}
		update_option( self::OPTION_NAME, self::get_defaults() );
		wp_safe_redirect( admin_url( 'admin.php?page=chartquill-settings&chartquill_reset=1' ) );
		exit;
	}

	/** Load the standard WordPress colour picker only on ChartQuill settings. */
	public static function enqueue_assets( string $hook_suffix ): void {
		if ( Admin_Home::PAGE_SLUG . '_page_' . self::PAGE_SLUG !== $hook_suffix ) {
			return;
		}

		wp_enqueue_style( 'wp-color-picker' );
		wp_enqueue_script( 'wp-color-picker' );

		$initializer = <<<'JS'
jQuery( function( $ ) {
	$( '#chartquill-default-chart-color' ).wpColorPicker();
	$( '#chartquill-copy-summary' ).on( 'click', async function() {
		const field = document.getElementById( 'chartquill-support-summary' );
		const status = document.getElementById( 'chartquill-copy-status' );
		try {
			await navigator.clipboard.writeText( field.value );
			status.textContent = this.dataset.copied;
		} catch ( error ) {
			field.focus();
			field.select();
			status.textContent = this.dataset.fallback;
		}
	} );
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
		<div class="wrap chartquill-admin-page">
			<?php Admin_Home::render_header( __( 'ChartQuill Settings', 'chartquill' ) ); ?>
			<?php settings_errors(); ?>
			<?php if ( isset( $_GET['chartquill_reset'] ) && '1' === $_GET['chartquill_reset'] ) : // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only status notice. ?>
				<div class="notice notice-success"><p><?php esc_html_e( 'The default chart colour has been reset. Saved charts and the brand palette are unchanged.', 'chartquill' ); ?></p></div>
			<?php endif; ?>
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
			<div class="card">
				<h2><?php esc_html_e( 'Support summary', 'chartquill' ); ?></h2>
				<p id="chartquill-summary-description"><?php esc_html_e( 'Basic technical details to include in a support request. This excludes site addresses, chart data, settings, personal information, and license keys. Nothing is sent automatically.', 'chartquill' ); ?></p>
				<label class="screen-reader-text" for="chartquill-support-summary"><?php esc_html_e( 'Support summary', 'chartquill' ); ?></label>
				<textarea id="chartquill-support-summary" class="large-text code" rows="7" readonly aria-describedby="chartquill-summary-description"><?php echo esc_textarea( self::get_support_summary() ); ?></textarea>
				<p><button type="button" class="button" id="chartquill-copy-summary" data-copied="<?php esc_attr_e( 'Summary copied.', 'chartquill' ); ?>" data-fallback="<?php esc_attr_e( 'Select and copy the summary above.', 'chartquill' ); ?>"><?php esc_html_e( 'Copy support summary', 'chartquill' ); ?></button></p>
				<p id="chartquill-copy-status" role="status" aria-live="polite"></p>
			</div>
			<div class="card">
				<h2><?php esc_html_e( 'Reset default chart colour', 'chartquill' ); ?></h2>
				<p><?php esc_html_e( 'New charts will inherit the theme colour. Saved charts and the Pro brand palette will not change.', 'chartquill' ); ?></p>
				<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
					<input type="hidden" name="action" value="chartquill_reset_defaults">
					<?php wp_nonce_field( 'chartquill_reset_defaults' ); ?>
					<p><label><input type="checkbox" name="chartquill_confirm_reset" value="1" required> <?php esc_html_e( 'Reset the default colour for new charts.', 'chartquill' ); ?></label></p>
					<?php submit_button( __( 'Reset default colour', 'chartquill' ), 'secondary' ); ?>
				</form>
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
