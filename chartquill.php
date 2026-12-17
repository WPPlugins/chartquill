<?php

/**
 * Plugin Name:       ChartQuill
 * Description:       Build responsive WordPress charts with CSV import, 14 Free styles including line sparklines, linked tables, and local rendering.
 * Version:           1.4.2
 * Requires at least: 6.8
 * Requires PHP:      8.1
 * Author:            David Gwyer
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       chartquill
 *
 *
 * @package ChartQuill
 */
declare (strict_types = 1);
defined( 'ABSPATH' ) || exit;
/*
 * When the free edition is already active, let the shared Freemius instance
 * associate itself with this paid plugin file. Freemius can then deactivate the
 * free edition without booting two copies of ChartQuill in the same request.
 */
if ( function_exists( 'chartquill_fs' ) ) {
    chartquill_fs()->set_basename( false, __FILE__ );
} else {
    require_once __DIR__ . '/vendor/autoload.php';
    $chartquill_freemius = (static function () : Freemius {
        if ( !function_exists( 'chartquill_fs' ) ) {
            /**
             * Access the shared Freemius SDK instance.
             *
             * @return Freemius
             */
            function chartquill_fs() {
                global $chartquill_fs;
                if ( !isset( $chartquill_fs ) ) {
                    // Include Freemius SDK.
                    // SDK is auto-loaded through Composer
                    $chartquill_fs = fs_dynamic_init( array(
                        'id'               => '34550',
                        'slug'             => 'chartquill',
                        'premium_slug'     => 'chartquill-pro',
                        'type'             => 'plugin',
                        'public_key'       => 'pk_dfeac4f26b83699aa5f329de7708d',
                        'is_premium'       => false,
                        'premium_suffix'   => 'Pro',
                        'has_addons'       => false,
                        'has_paid_plans'   => true,
                        'is_org_compliant' => true,
                        'menu'             => array(
                            'slug'       => 'chartquill',
                            'first-path' => 'admin.php?page=chartquill',
                            'support'    => false,
                        ),
                        'is_live'          => true,
                    ) );
                }
                return $chartquill_fs;
            }

            // Init Freemius.
            chartquill_fs();
            // Signal that SDK was initiated.
            do_action( 'chartquill_fs_loaded' );
        }
        return chartquill_fs();
    })();
    define( 'CHARTQUILL_VERSION', '1.4.2' );
    define( 'CHARTQUILL_FILE', __FILE__ );
    define( 'CHARTQUILL_PATH', plugin_dir_path( __FILE__ ) );
    require_once CHARTQUILL_PATH . 'includes/class-chart-document.php';
    require_once CHARTQUILL_PATH . 'includes/class-chart-table.php';
    require_once CHARTQUILL_PATH . 'includes/class-activation-journey.php';
    require_once CHARTQUILL_PATH . 'includes/class-admin-home.php';
    require_once CHARTQUILL_PATH . 'includes/class-plugin-settings.php';
    require_once CHARTQUILL_PATH . 'includes/class-patterns.php';
    require_once CHARTQUILL_PATH . 'includes/class-uninstaller.php';
    require_once CHARTQUILL_PATH . 'includes/class-plugin.php';
    $chartquill_freemius->add_filter( 'pricing/show_annual_in_monthly', '__return_false' );
    require_once CHARTQUILL_PATH . 'includes/class-chartquill-introductory-pricing.php';
    \ChartQuill_Introductory_Pricing::register( array(
        'page'        => 'chartquill-pricing',
        'handle'      => 'wpgo-chartquill-introductory-pricing',
        'plugin_file' => CHARTQUILL_FILE,
        'script'      => 'includes/assets/wpgo-introductory-pricing.js',
        'style'       => 'includes/assets/wpgo-introductory-pricing.css',
        'version'     => CHARTQUILL_VERSION,
        'tiers'       => array(
            '1'  => array(
                'firstYear' => '$59',
                'renewal'   => '$79',
                'coupon'    => 'CQ1STYEAR20',
            ),
            '3'  => array(
                'firstYear' => '$129',
                'renewal'   => '$149',
                'coupon'    => 'CQ3SITE20',
            ),
            '25' => array(
                'firstYear' => '$179',
                'renewal'   => '$299',
                'coupon'    => 'CQ25SITE120',
            ),
        ),
    ) );
    $chartquill_freemius->add_action( 'after_uninstall', array(ChartQuill\Uninstaller::class, 'run') );
    ChartQuill\Plugin::boot();
    unset($chartquill_freemius);
}