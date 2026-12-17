<?php
/**
 * Main plugin coordinator.
 *
 * @package ChartQuill
 */

declare(strict_types=1);

namespace ChartQuill;

defined( 'ABSPATH' ) || exit;

/**
 * Registers ChartQuill with WordPress.
 */
final class Plugin {
	/**
	 * Register plugin hooks.
	 */
	public static function boot(): void {
		add_action( 'init', array( self::class, 'register_blocks' ) );
		add_action( 'admin_init', array( Plugin_Settings::class, 'register_settings' ) );
		add_action( 'admin_post_chartquill_reset_defaults', array( Plugin_Settings::class, 'handle_reset' ) );
		add_action( 'admin_menu', array( Admin_Home::class, 'add_menu_page' ), 9 );
		add_action( 'admin_menu', array( Plugin_Settings::class, 'add_menu_page' ), 10 );
		add_action( 'admin_menu', array( Plugin_Settings::class, 'order_menu' ), PHP_INT_MAX );
		add_action( 'admin_enqueue_scripts', array( Admin_Home::class, 'enqueue_assets' ) );
		add_action( 'admin_enqueue_scripts', array( Plugin_Settings::class, 'enqueue_assets' ) );
		add_action( 'init', array( Patterns::class, 'register' ) );
		Activation_Journey::boot();
		add_action( 'enqueue_block_editor_assets', array( self::class, 'enqueue_editor_settings' ) );
		add_filter( 'block_categories_all', array( self::class, 'register_block_category' ) );
		add_filter( 'default_content', array( self::class, 'add_onboarding_default_content' ), 10, 2 );
	}

	/**
	 * Add a dedicated inserter category for ChartQuill recipes.
	 *
	 * @param array<int, array<string, mixed>> $categories Existing block categories.
	 * @return array<int, array<string, mixed>>
	 */
	public static function register_block_category( array $categories ): array {
		foreach ( $categories as $category ) {
			if ( isset( $category['slug'] ) && 'chartquill' === $category['slug'] ) {
				return $categories;
			}
		}

		$categories[] = array(
			'slug'  => 'chartquill',
			'title' => __( 'ChartQuill', 'chartquill' ),
			'icon'  => null,
		);

		return $categories;
	}

	/** Attach safe new-chart defaults to the common editor bundle. */
	public static function enqueue_editor_settings(): void {
		$block_type = \WP_Block_Type_Registry::get_instance()->get_registered( 'chartquill/chart' );

		if ( ! $block_type instanceof \WP_Block_Type ) {
			return;
		}

		$editor_settings = Plugin_Settings::get_editor_settings();
		$upgrade_url     = self::get_editor_upgrade_url();

		if ( '' !== $upgrade_url ) {
			$editor_settings['upgradeUrl'] = $upgrade_url;
		}

		$settings = wp_json_encode( $editor_settings );

		if ( ! is_string( $settings ) ) {
			return;
		}

		foreach ( $block_type->editor_script_handles as $handle ) {
			if ( '' === $handle ) {
				continue;
			}

			wp_add_inline_script(
				$handle,
				'window.chartquillEditorSettings = ' . $settings . ';',
				'before'
			);
		}
	}

	/**
	 * Seed an explicitly requested chart-family picker into an empty new editor.
	 *
	 * WordPress applies this filter only while preparing default content. The
	 * existing content check remains a second fail-closed boundary.
	 *
	 * @param string $content Existing default content.
	 * @param object $post    Post-like object supplied by WordPress.
	 */
	public static function add_onboarding_default_content( string $content, object $post ): string {
		if ( '' !== $content ) {
			return $content;
		}

		$post_type = isset( $post->post_type ) && is_string( $post->post_type )
			? $post->post_type
			: '';
		if ( ! in_array( $post_type, array( 'post', 'page' ), true ) ) {
			return $content;
		}

		$example = self::get_editor_start_example();
		$family  = self::get_editor_start_family();
		if ( '' === $family && '' === $example ) {
			return $content;
		}

		$attributes = '' !== $example
			? array(
				'chartSetupSubtype' => Admin_Home::get_example_subtype( $example ),
			)
			: array( 'chartSetupFamily' => $family );

		return serialize_block(
			array(
				'blockName'    => 'chartquill/chart',
				'attrs'        => $attributes,
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			)
		);
	}

	/**
	 * Return a requested first-chart family only on a new editor screen.
	 */
	public static function get_editor_start_family(): string {
		if ( '' !== self::get_editor_start_example() ) {
			return '';
		}

		if ( ! function_exists( 'get_current_screen' ) ) {
			return '';
		}

		$screen = get_current_screen();
		if ( null === $screen || 'post' !== $screen->base || 'add' !== $screen->action ) {
			return '';
		}

		// This read-only query parameter changes no server-side state.
		// phpcs:disable WordPress.Security.NonceVerification.Recommended
		$requested_family = isset( $_GET['chartquill_start'] ) && is_string( $_GET['chartquill_start'] )
			? sanitize_key( wp_unslash( $_GET['chartquill_start'] ) )
			: '';
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
		if ( '' === $requested_family ) {
			return '';
		}

		return Admin_Home::normalize_chart_family( $requested_family );
	}

	/** Return a requested worked example only on a new editor screen. */
	public static function get_editor_start_example(): string {
		if ( ! function_exists( 'get_current_screen' ) ) {
			return '';
		}

		$screen = get_current_screen();
		if ( null === $screen || 'post' !== $screen->base || 'add' !== $screen->action ) {
			return '';
		}

		// This read-only query parameter changes no server-side state.
		// phpcs:disable WordPress.Security.NonceVerification.Recommended
		$requested_example = isset( $_GET['chartquill_example'] ) && is_string( $_GET['chartquill_example'] )
			? sanitize_key( wp_unslash( $_GET['chartquill_example'] ) )
			: '';
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
		if ( '' === $requested_example ) {
			return '';
		}

		return Admin_Home::normalize_chart_example( $requested_example );
	}

	/**
	 * Return the SDK-owned upgrade page for administrators without exposing secrets.
	 */
	public static function get_editor_upgrade_url(): string {
		if ( ! function_exists( 'chartquill_fs' ) || ! current_user_can( 'manage_options' ) ) {
			return '';
		}

		return esc_url_raw( \chartquill_fs()->get_upgrade_url() );
	}

	/**
	 * Register blocks from their built metadata.
	 */
	public static function register_blocks(): void {
		$build_directory = CHARTQUILL_PATH . 'build/blocks';
		$manifest        = CHARTQUILL_PATH . 'build/blocks-manifest.php';

		if ( ! file_exists( $build_directory . '/chart/block.json' ) ) {
			if ( is_admin() ) {
				add_action( 'admin_notices', array( self::class, 'render_build_notice' ) );
			}

			return;
		}

		if ( function_exists( 'wp_register_block_types_from_metadata_collection' ) && file_exists( $manifest ) ) {
			wp_register_block_types_from_metadata_collection( $build_directory, $manifest );

			return;
		}

		foreach ( array( 'chart', 'data-table' ) as $block_name ) {
			$block_directory = $build_directory . '/' . $block_name;
			if ( file_exists( $block_directory . '/block.json' ) ) {
				register_block_type( $block_directory );
			}
		}
	}

	/**
	 * Explain how to create missing block assets in a development checkout.
	 */
	public static function render_build_notice(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		?>
		<div class="notice notice-warning">
			<p><?php esc_html_e( 'ChartQuill needs compiled block assets. Run npm install, then npm run build in the plugin directory.', 'chartquill' ); ?></p>
		</div>
		<?php
	}
}
