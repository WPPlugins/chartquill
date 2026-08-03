<?php
/**
 * ChartQuill uninstall cleanup.
 *
 * @package ChartQuill
 */

declare(strict_types=1);

namespace ChartQuill;

defined( 'ABSPATH' ) || exit;

/** Removes plugin-owned settings after Freemius records the uninstall event. */
final class Uninstaller {
	/** Delete ChartQuill-owned options. */
	public static function run(): void {
		delete_option( Settings_Page::OPTION_NAME );
	}
}
