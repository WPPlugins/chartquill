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
		add_action( 'admin_init', array( Settings_Page::class, 'register_settings' ) );
		add_action( 'admin_menu', array( Settings_Page::class, 'add_menu_page' ) );
		add_action( 'admin_enqueue_scripts', array( Settings_Page::class, 'enqueue_assets' ) );
		add_action( 'init', array( Patterns::class, 'register' ) );
		add_action( 'enqueue_block_editor_assets', array( self::class, 'enqueue_editor_settings' ) );
		add_filter( 'block_categories_all', array( self::class, 'register_block_category' ) );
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

		array_unshift(
			$categories,
			array(
				'slug'  => 'chartquill',
				'title' => __( 'ChartQuill', 'chartquill' ),
				'icon'  => null,
			)
		);

		return $categories;
	}

	/** Attach safe new-chart defaults to the common editor bundle. */
	public static function enqueue_editor_settings(): void {
		$block_type = \WP_Block_Type_Registry::get_instance()->get_registered( 'chartquill/chart' );

		if ( ! $block_type instanceof \WP_Block_Type ) {
			return;
		}

		$editor_settings = Settings_Page::get_editor_settings();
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
