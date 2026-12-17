<?php
/**
 * ChartQuill admin home.
 *
 * @package ChartQuill
 */

declare(strict_types=1);

namespace ChartQuill;

defined( 'ABSPATH' ) || exit;

/**
 * Provides a useful first-run destination and durable chart workspace.
 */
final class Admin_Home {
	/** Stable top-level menu slug shared with Freemius. */
	public const PAGE_SLUG = 'chartquill';

	/** Chart families that can be handed off safely to a new editor session. */
	private const CHART_FAMILIES = array( 'bar', 'line', 'scatter', 'histogram', 'heatmap', 'pie' );

	/** Free chart examples that can be opened directly with editable sample data. */
	private const CHART_EXAMPLES = array(
		'quarterly-revenue'     => 'grouped-vertical-bar',
		'audience-growth'       => 'line',
		'campaign-performance'  => 'scatter',
		'weekly-activity'       => 'heatmap',
		'customer-journey'      => 'funnel-chart',
		'daily-reader-activity' => 'calendar-heatmap',
	);

	/** Register the top-level ChartQuill menu and its durable Home item. */
	public static function add_menu_page(): void {
		add_menu_page(
			__( 'ChartQuill', 'chartquill' ),
			__( 'ChartQuill', 'chartquill' ),
			'edit_posts',
			self::PAGE_SLUG,
			array( self::class, 'render_page' ),
			'dashicons-chart-bar'
		);

		add_submenu_page(
			self::PAGE_SLUG,
			__( 'ChartQuill Home', 'chartquill' ),
			__( 'Home', 'chartquill' ),
			'edit_posts',
			self::PAGE_SLUG,
			array( self::class, 'render_page' )
		);
	}

	/** Load the focused admin-home presentation only on ChartQuill Home. */
	public static function enqueue_assets( string $hook_suffix ): void {
		if ( in_array( $hook_suffix, array( 'toplevel_page_chartquill', 'chartquill_page_chartquill-settings', 'chartquill_page_chartquill-new-features' ), true ) ) {
			wp_enqueue_style( 'chartquill-admin-header', plugins_url( 'includes/assets/admin-header.css', CHARTQUILL_FILE ), array(), CHARTQUILL_VERSION );
		}
		if ( 'toplevel_page_' . self::PAGE_SLUG !== $hook_suffix ) {
			return;
		}

		wp_enqueue_style(
			'chartquill-admin-home',
			plugins_url( 'includes/assets/admin-home.css', CHARTQUILL_FILE ),
			array(),
			CHARTQUILL_VERSION
		);
	}

	/**
	 * Return a new-editor URL that requests one supported chart family.
	 */
	public static function get_start_url( string $family ): string {
		$family    = self::normalize_chart_family( $family );
		$post_type = current_user_can( 'edit_pages' ) ? 'page' : 'post';

		return add_query_arg(
			array(
				'post_type'        => $post_type,
				'chartquill_start' => $family,
			),
			admin_url( 'post-new.php' )
		);
	}

	/** Return a new-editor URL that opens one maintained editable example. */
	public static function get_example_url( string $example ): string {
		$example   = self::normalize_chart_example( $example );
		$post_type = current_user_can( 'edit_pages' ) ? 'page' : 'post';

		return add_query_arg(
			array(
				'post_type'          => $post_type,
				'chartquill_example' => $example,
			),
			admin_url( 'post-new.php' )
		);
	}

	/**
	 * Normalize an editor handoff family, failing closed to the basic Bar family.
	 */
	public static function normalize_chart_family( string $family ): string {
		$family = sanitize_key( $family );

		return in_array( $family, self::CHART_FAMILIES, true ) ? $family : 'bar';
	}

	/** Normalize an example identifier, failing closed to the first Free example. */
	public static function normalize_chart_example( string $example ): string {
		$example = sanitize_key( $example );

		return array_key_exists( $example, self::CHART_EXAMPLES ) ? $example : 'quarterly-revenue';
	}

	/** Return the registered chart subtype used by one normalized example. */
	public static function get_example_subtype( string $example ): string {
		return self::CHART_EXAMPLES[ self::normalize_chart_example( $example ) ];
	}

	/** Determine whether the current installation can execute Pro features. */
	public static function is_pro_active(): bool {
		if ( ! function_exists( 'chartquill_fs' ) ) {
			return false;
		}

		$freemius = \chartquill_fs();

		return method_exists( $freemius, 'can_use_premium_code' ) && $freemius->can_use_premium_code();
	}

	/** Render the shared product identity without changing page content. */
	public static function render_header( string $title ): void {
		$is_pro = self::is_pro_active();
		?>
		<header class="chartquill-admin-header">
			<img src="<?php echo esc_url( plugins_url( 'includes/assets/icon-128x128.png', CHARTQUILL_FILE ) ); ?>" width="56" height="56" alt="" />
			<div class="chartquill-admin-header__identity">
				<h1><?php echo esc_html( $title ); ?></h1>
				<a href="https://wpgoplugins.com/documentation/chartquill/changelog/" target="_blank" rel="noopener noreferrer"><?php echo esc_html( CHARTQUILL_VERSION ); ?><span class="screen-reader-text"> <?php esc_html_e( 'Changelog (opens in a new tab)', 'chartquill' ); ?></span></a>
			</div>
			<span class="chartquill-admin-header__edition<?php echo $is_pro ? ' is-pro' : ''; ?>"><?php echo esc_html( $is_pro ? __( 'Pro', 'chartquill' ) : __( 'Free', 'chartquill' ) ); ?></span>
			<a class="button chartquill-admin-header__feedback" href="<?php echo esc_url( admin_url( 'admin.php?page=chartquill-contact' ) ); ?>"><?php esc_html_e( 'Send feedback', 'chartquill' ); ?></a>
		</header>
		<hr class="wp-header-end" />
		<?php
	}

	/** Render the complete Home experience. */
	public static function render_page(): void {
		if ( ! current_user_can( 'edit_posts' ) ) {
			wp_die( esc_html__( 'You do not have permission to create ChartQuill charts.', 'chartquill' ) );
		}

		$is_pro       = self::is_pro_active();
		$docs_url     = 'https://wpgoplugins.com/documentation/chartquill/';
		$settings_url = admin_url( 'admin.php?page=' . Plugin_Settings::PAGE_SLUG );
		$account_url  = admin_url( 'admin.php?page=chartquill-account' );
		$upgrade_url  = self::get_upgrade_url();
		$families     = array(
			array(
				'family'      => 'bar',
				'title'       => __( 'Bar chart', 'chartquill' ),
				'description' => __( 'Compare categories', 'chartquill' ),
			),
			array(
				'family'      => 'line',
				'title'       => __( 'Line chart', 'chartquill' ),
				'description' => __( 'Show change over time', 'chartquill' ),
			),
			array(
				'family'      => 'scatter',
				'title'       => __( 'Scatter plot', 'chartquill' ),
				'description' => __( 'Compare two measures', 'chartquill' ),
			),
			array(
				'family'      => 'pie',
				'title'       => __( 'Pie chart', 'chartquill' ),
				'description' => __( 'Show parts of a whole', 'chartquill' ),
			),
			array(
				'family'      => 'histogram',
				'title'       => __( 'Histogram', 'chartquill' ),
				'description' => __( 'Show a distribution', 'chartquill' ),
			),
			array(
				'family'      => 'heatmap',
				'title'       => __( 'Heatmap', 'chartquill' ),
				'description' => __( 'Reveal matrix patterns', 'chartquill' ),
			),
		);
		$outcomes     = array(
			array(
				'family'      => 'bar',
				'eyebrow'     => __( 'Compare', 'chartquill' ),
				'title'       => __( 'Show what is bigger, smaller, or different', 'chartquill' ),
				'description' => __( 'Use bars, dots, or lollipops to make category comparisons easy to scan.', 'chartquill' ),
				'icon'        => 'chart-bar',
			),
			array(
				'family'      => 'line',
				'eyebrow'     => __( 'Change', 'chartquill' ),
				'title'       => __( 'Make movement over time clear', 'chartquill' ),
				'description' => __( 'Turn a sequence into a readable trend with optional series and points.', 'chartquill' ),
				'icon'        => 'chart-line',
			),
			array(
				'family'      => 'pie',
				'eyebrow'     => __( 'Composition', 'chartquill' ),
				'title'       => __( 'Explain how the whole is divided', 'chartquill' ),
				'description' => __( 'Show a focused set of parts with direct percentage or formatted-value labels.', 'chartquill' ),
				'icon'        => 'chart-pie',
			),
			array(
				'family'      => 'scatter',
				'eyebrow'     => __( 'Relationship', 'chartquill' ),
				'title'       => __( 'Reveal how two measures move together', 'chartquill' ),
				'description' => __( 'Use a scatter plot to expose clusters, gaps, and possible relationships.', 'chartquill' ),
				'icon'        => 'share-alt2',
			),
			array(
				'family'      => 'histogram',
				'eyebrow'     => __( 'Distribution', 'chartquill' ),
				'title'       => __( 'Show where observations are concentrated', 'chartquill' ),
				'description' => __( 'Group numeric observations into a trustworthy view of spread and frequency.', 'chartquill' ),
				'icon'        => 'chart-area',
			),
			array(
				'family'      => 'heatmap',
				'eyebrow'     => __( 'Pattern', 'chartquill' ),
				'title'       => __( 'Spot intensity across a compact matrix', 'chartquill' ),
				'description' => __( 'Use colour and values to surface high, low, and repeated combinations.', 'chartquill' ),
				'icon'        => 'screenoptions',
			),
		);
		$examples     = array(
			array(
				'id'          => 'quarterly-revenue',
				'family'      => 'bar',
				'title'       => __( 'Compare quarterly revenue', 'chartquill' ),
				'description' => __( 'A grouped bar chart with two regions and a clear business comparison.', 'chartquill' ),
			),
			array(
				'id'          => 'audience-growth',
				'family'      => 'line',
				'title'       => __( 'Show audience growth', 'chartquill' ),
				'description' => __( 'A clean time series ready for dates, milestones, and a stronger editorial takeaway.', 'chartquill' ),
			),
			array(
				'id'          => 'campaign-performance',
				'family'      => 'scatter',
				'title'       => __( 'Explore campaign performance', 'chartquill' ),
				'description' => __( 'A relationship plot that compares spend and conversions across channels.', 'chartquill' ),
			),
			array(
				'id'          => 'weekly-activity',
				'family'      => 'heatmap',
				'title'       => __( 'Spot a weekly pattern', 'chartquill' ),
				'description' => __( 'A compact colour matrix that makes busy and quiet combinations easy to find.', 'chartquill' ),
			),
			array(
				'id'          => 'customer-journey',
				'family'      => 'bar',
				'title'       => __( 'Follow a customer journey', 'chartquill' ),
				'description' => __( 'An ordered funnel with exact stage values and conversion from the first step.', 'chartquill' ),
			),
			array(
				'id'          => 'daily-reader-activity',
				'family'      => 'heatmap',
				'title'       => __( 'Find a daily rhythm', 'chartquill' ),
				'description' => __( 'A calendar heatmap that reveals busy weeks, quiet days, and campaign lifts.', 'chartquill' ),
			),
		);
		?>
		<div class="wrap chartquill-home">
			<?php self::render_header( __( 'ChartQuill Home', 'chartquill' ) ); ?>
			<section class="chartquill-home__hero chartquill-home__start">
				<div class="chartquill-home__hero-copy">
					<p class="chartquill-home__edition">
						<?php esc_html_e( 'Start here', 'chartquill' ); ?>
					</p>
					<h2><?php esc_html_e( 'Publish charts people can understand.', 'chartquill' ); ?></h2>
					<p class="chartquill-home__lede">
						<?php esc_html_e( 'Bring in spreadsheet data, shape the comparison, and add the context that turns a visual into a useful part of your story.', 'chartquill' ); ?>
					</p>
					<div class="chartquill-home__actions">
						<a class="button button-primary button-hero" href="<?php echo esc_url( self::get_start_url( 'bar' ) ); ?>">
							<?php esc_html_e( 'Create your first chart', 'chartquill' ); ?>
						</a>
						<a class="button button-secondary button-hero" href="<?php echo esc_url( self::get_example_url( 'quarterly-revenue' ) ); ?>">
							<?php esc_html_e( 'Start from an example layout', 'chartquill' ); ?>
						</a>
					</div>
					<p class="chartquill-home__action-note">
						<?php esc_html_e( 'Both options open an unsaved editor. The example arrives with editable sample data ready to replace.', 'chartquill' ); ?>
					</p>
					<p><a href="<?php echo esc_url( self::get_start_url( 'line' ) ); ?>"><?php esc_html_e( 'Try a compact Line sparkline', 'chartquill' ); ?></a>
					<?php if ( $is_pro ) : ?>
						<?php esc_html_e( 'Or open Patterns in the editor for a mixed-format Business, Finance or Activity report.', 'chartquill' ); ?>
					<?php endif; ?></p>
				</div>
				<aside class="chartquill-home__quick-links">
					<h2><?php esc_html_e( 'Quick links', 'chartquill' ); ?></h2>
					<ul>
						<li><a href="<?php echo esc_url( $docs_url ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Documentation (opens in a new tab)', 'chartquill' ); ?></a></li>
						<li><a href="<?php echo esc_url( admin_url( 'admin.php?page=chartquill-new-features' ) ); ?>"><?php esc_html_e( 'New features and changelog', 'chartquill' ); ?></a></li>
						<?php if ( current_user_can( 'manage_options' ) ) : ?>
							<li><a href="<?php echo esc_url( $settings_url ); ?>"><?php esc_html_e( 'Settings and support summary', 'chartquill' ); ?></a></li>
						<?php endif; ?>
						<?php if ( $is_pro ) : ?>
							<li><a href="<?php echo esc_url( admin_url( 'admin.php?page=chartquill-contact' ) ); ?>"><?php esc_html_e( 'Contact support', 'chartquill' ); ?></a></li>
						<?php else : ?>
							<li><a href="https://wordpress.org/support/plugin/chartquill/" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Support forum (opens in a new tab)', 'chartquill' ); ?></a></li>
						<?php endif; ?>
					</ul>
				</aside>
			</section>

			<section class="chartquill-home__quick-start" aria-labelledby="chartquill-quick-start-heading">
				<h2 id="chartquill-quick-start-heading"><?php esc_html_e( 'Quick start', 'chartquill' ); ?></h2>
				<div class="chartquill-home__walkthrough">
					<?php
					$steps = array(
						array( 'quick-start-data.png', __( '1. Bring in your data', 'chartquill' ), __( 'Type, paste, or import a CSV or TSV file, then choose Apply data.', 'chartquill' ), __( 'ChartQuill data grid with file import and editable cells', 'chartquill' ) ),
						array( 'quick-start-chart.png', __( '2. Shape your chart', 'chartquill' ), __( 'Choose a chart style, confirm the mapped fields, and add a title, summary and source.', 'chartquill' ), __( 'A grouped horizontal bar chart with a title, legend and source', 'chartquill' ) ),
						array( 'quick-start-table.png', __( '3. Publish with context', 'chartquill' ), __( 'Preview your chart and optionally add a linked Chart Data Table before publishing.', 'chartquill' ), __( 'A Chart Data Table showing the values behind a chart', 'chartquill' ) ),
					);
					foreach ( $steps as $step ) :
						?>
						<article><img src="<?php echo esc_url( plugins_url( 'includes/assets/' . $step[0], CHARTQUILL_FILE ) ); ?>" alt="<?php echo esc_attr( $step[3] ); ?>" loading="lazy" /><h3><?php echo esc_html( $step[1] ); ?></h3><p><?php echo esc_html( $step[2] ); ?></p></article>
					<?php endforeach; ?>
				</div>
			</section>

			<section class="chartquill-home__section" aria-labelledby="chartquill-family-heading">
				<p class="chartquill-home__kicker"><?php esc_html_e( 'Start with a chart', 'chartquill' ); ?></p>
				<h2 id="chartquill-family-heading"><?php esc_html_e( 'Choose a chart type', 'chartquill' ); ?></h2>
				<p class="chartquill-home__section-intro">
					<?php esc_html_e( 'Already know the format you need? Open a new, unsaved page with that chart family ready to configure.', 'chartquill' ); ?>
				</p>
				<div class="chartquill-home__families">
					<?php foreach ( $families as $family ) : ?>
						<a class="chartquill-home__family chartquill-home__family--<?php echo esc_attr( $family['family'] ); ?>" href="<?php echo esc_url( self::get_start_url( $family['family'] ) ); ?>">
							<span class="chartquill-home__family-preview" aria-hidden="true"><i class="chartquill-home__family-mark"></i><i class="chartquill-home__family-mark"></i><i class="chartquill-home__family-mark"></i><i class="chartquill-home__family-mark"></i><i class="chartquill-home__family-mark"></i><i class="chartquill-home__family-mark"></i></span>
							<span class="chartquill-home__family-copy">
								<strong><?php echo esc_html( $family['title'] ); ?></strong>
								<span><?php echo esc_html( $family['description'] ); ?></span>
							</span>
							<span class="dashicons dashicons-arrow-right-alt2" aria-hidden="true"></span>
						</a>
					<?php endforeach; ?>
				</div>
			</section>

			<section class="chartquill-home__section" aria-labelledby="chartquill-example-heading">
				<p class="chartquill-home__kicker"><?php esc_html_e( 'Learn from a worked example', 'chartquill' ); ?></p>
				<h2 id="chartquill-example-heading"><?php esc_html_e( 'Open a chart you can immediately make your own', 'chartquill' ); ?></h2>
				<p class="chartquill-home__section-intro">
					<?php esc_html_e( 'Each example opens in a new, unsaved editor with editable data, labels, and presentation settings. Nothing is published automatically.', 'chartquill' ); ?>
				</p>
				<div class="chartquill-home__examples">
					<?php foreach ( $examples as $example ) : ?>
						<a class="chartquill-home__example chartquill-home__example--<?php echo esc_attr( $example['family'] ); ?>" href="<?php echo esc_url( self::get_example_url( $example['id'] ) ); ?>">
							<span class="chartquill-home__example-preview" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
							<strong><?php echo esc_html( $example['title'] ); ?></strong>
							<span class="chartquill-home__example-description"><?php echo esc_html( $example['description'] ); ?></span>
							<em><?php esc_html_e( 'Open editable example', 'chartquill' ); ?><span class="dashicons dashicons-arrow-right-alt2" aria-hidden="true"></span></em>
						</a>
					<?php endforeach; ?>
				</div>
			</section>

			<section class="chartquill-home__section" aria-labelledby="chartquill-outcome-heading">
				<p class="chartquill-home__kicker"><?php esc_html_e( 'Start with the question', 'chartquill' ); ?></p>
				<h2 id="chartquill-outcome-heading"><?php esc_html_e( 'What do you want readers to see?', 'chartquill' ); ?></h2>
				<p class="chartquill-home__section-intro">
					<?php esc_html_e( 'Choose an outcome. ChartQuill will open the right chart family with editable sample data, so you can learn by replacing it with your own.', 'chartquill' ); ?>
				</p>
				<div class="chartquill-home__outcomes">
					<?php foreach ( $outcomes as $outcome ) : ?>
						<a class="chartquill-home__outcome" href="<?php echo esc_url( self::get_start_url( $outcome['family'] ) ); ?>">
							<span class="dashicons dashicons-<?php echo esc_attr( $outcome['icon'] ); ?>" aria-hidden="true"></span>
							<span class="chartquill-home__outcome-copy">
								<span class="chartquill-home__outcome-eyebrow"><?php echo esc_html( $outcome['eyebrow'] ); ?></span>
								<strong><?php echo esc_html( $outcome['title'] ); ?></strong>
								<span class="chartquill-home__outcome-description"><?php echo esc_html( $outcome['description'] ); ?></span>
							</span>
							<span class="dashicons dashicons-arrow-right-alt2 chartquill-home__outcome-arrow" aria-hidden="true"></span>
						</a>
					<?php endforeach; ?>
				</div>
			</section>

			<div class="chartquill-home__columns">
				<section class="chartquill-home__panel">
					<p class="chartquill-home__kicker"><?php esc_html_e( 'From sheet to story', 'chartquill' ); ?></p>
					<h2><?php esc_html_e( 'A focused workflow, not another design tool.', 'chartquill' ); ?></h2>
					<ol class="chartquill-home__steps">
						<li><span class="chartquill-home__step-number">1</span><div><strong><?php esc_html_e( 'Bring in the data', 'chartquill' ); ?></strong><p><?php esc_html_e( 'Type, paste, or import a local CSV or TSV file into one controlled grid.', 'chartquill' ); ?></p></div></li>
						<li><span class="chartquill-home__step-number">2</span><div><strong><?php esc_html_e( 'Shape the comparison', 'chartquill' ); ?></strong><p><?php esc_html_e( 'Map fields, choose a chart style, and format values without leaving the block editor.', 'chartquill' ); ?></p></div></li>
						<li><span class="chartquill-home__step-number">3</span><div><strong><?php esc_html_e( 'Publish with context', 'chartquill' ); ?></strong><p><?php esc_html_e( 'Add a title, summary, source, and optional linked table so the meaning survives beyond the visual.', 'chartquill' ); ?></p></div></li>
					</ol>
				</section>
				<section class="chartquill-home__panel chartquill-home__panel--quiet">
					<p class="chartquill-home__kicker"><?php esc_html_e( 'Built for publishing', 'chartquill' ); ?></p>
					<h2><?php esc_html_e( 'Your data stays in WordPress.', 'chartquill' ); ?></h2>
					<ul class="chartquill-home__checks">
						<li><?php esc_html_e( 'Responsive, self-hosted chart rendering', 'chartquill' ); ?></li>
						<li><?php esc_html_e( 'Readable titles, summaries, sources, and semantic tables', 'chartquill' ); ?></li>
						<li><?php esc_html_e( 'Draft-safe data editing with validation before Apply', 'chartquill' ); ?></li>
						<li><?php esc_html_e( 'No chart iframe, hosted chart account, or rendering CDN', 'chartquill' ); ?></li>
					</ul>
					<a href="<?php echo esc_url( $docs_url ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Read the ChartQuill guide', 'chartquill' ); ?><span class="screen-reader-text"> <?php esc_html_e( '(opens in a new tab)', 'chartquill' ); ?></span></a>
				</section>
			</div>

			<?php if ( $is_pro ) : ?>
				<section class="chartquill-home__pro chartquill-home__pro--active">
					<div>
						<p class="chartquill-home__kicker"><?php esc_html_e( 'Your Pro toolkit is ready', 'chartquill' ); ?></p>
						<h2><?php esc_html_e( 'Build analysis and presentation into the same editorial workflow.', 'chartquill' ); ?></h2>
						<p><?php esc_html_e( 'Use advanced comparisons, transforms, uncertainty, annotations, and reusable brand colours without rebuilding your data.', 'chartquill' ); ?></p>
					</div>
					<div class="chartquill-home__actions">
						<?php if ( current_user_can( 'manage_options' ) ) : ?>
							<a class="button button-primary" href="<?php echo esc_url( $settings_url ); ?>"><?php esc_html_e( 'Set up brand colours', 'chartquill' ); ?></a>
							<a class="button button-secondary" href="<?php echo esc_url( $account_url ); ?>"><?php esc_html_e( 'Manage Pro account', 'chartquill' ); ?></a>
						<?php endif; ?>
					</div>
				</section>
			<?php elseif ( current_user_can( 'manage_options' ) ) : ?>
				<section class="chartquill-home__pro">
					<div>
						<p class="chartquill-home__kicker"><?php esc_html_e( 'When your work needs more', 'chartquill' ); ?></p>
						<h2><?php esc_html_e( 'Turn a useful chart into a professional report.', 'chartquill' ); ?></h2>
						<p><?php esc_html_e( 'ChartQuill Pro keeps the same data workflow and adds deeper analysis, richer comparisons, editorial annotation, and reusable brand presentation.', 'chartquill' ); ?></p>
					</div>
					<div class="chartquill-home__pro-benefits">
						<div><strong><?php esc_html_e( 'Compare with confidence', 'chartquill' ); ?></strong><span class="chartquill-home__pro-description"><?php esc_html_e( 'Stacked, 100% stacked, bullet, Likert, waterfall, box, bubble, and donut charts.', 'chartquill' ); ?></span></div>
						<div><strong><?php esc_html_e( 'Go beyond the basic view', 'chartquill' ); ?></strong><span class="chartquill-home__pro-description"><?php esc_html_e( 'Trends, uncertainty, rolling and indexed transforms, Top-N focus, advanced axes, and analysis controls.', 'chartquill' ); ?></span></div>
						<div><strong><?php esc_html_e( 'Publish on brand', 'chartquill' ); ?></strong><span class="chartquill-home__pro-description"><?php esc_html_e( 'Reusable palettes, precise colour rules, reference lines, ranges, callouts, and direct labels.', 'chartquill' ); ?></span></div>
					</div>
					<div class="chartquill-home__actions">
						<a class="button button-primary" href="<?php echo esc_url( $upgrade_url ); ?>"><?php esc_html_e( 'Explore ChartQuill Pro', 'chartquill' ); ?></a>
						<span><?php esc_html_e( 'Your Free charts and data stay exactly where they are.', 'chartquill' ); ?></span>
					</div>
				</section>
			<?php endif; ?>

			<?php Activation_Journey::render_prompt(); ?>
			<section class="chartquill-home__panel">
				<h2><?php esc_html_e( 'Need a hand?', 'chartquill' ); ?></h2>
				<p><?php esc_html_e( 'Ask a question or tell us how ChartQuill could work better for you.', 'chartquill' ); ?></p>
				<a class="button button-secondary" href="<?php echo esc_url( admin_url( 'admin.php?page=chartquill-contact' ) ); ?>"><?php esc_html_e( 'Contact support', 'chartquill' ); ?></a>
			</section>
		</div>
		<?php
	}

	/** Return the SDK-owned upgrade URL with a safe public fallback. */
	private static function get_upgrade_url(): string {
		if ( function_exists( 'chartquill_fs' ) ) {
			$url = \chartquill_fs()->get_upgrade_url();
			if ( '' !== trim( $url ) ) {
				return $url;
			}
		}

		return 'https://wpgoplugins.com/plugins/chartquill/';
	}
}
