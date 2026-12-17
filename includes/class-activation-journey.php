<?php
/**
 * Local ChartQuill activation milestones.
 *
 * @package ChartQuill
 */

declare(strict_types=1);

namespace ChartQuill;

defined( 'ABSPATH' ) || exit;

/** Tracks successful publishing locally and renders a restrained Home prompt. */
final class Activation_Journey {
	/** User meta key containing the number of distinct published chart posts. */
	public const COUNT_META = '_chartquill_published_chart_count';

	/** User meta key containing a terminal prompt state. */
	public const STATE_META = '_chartquill_review_prompt_state';

	/** User meta key containing the next eligible prompt timestamp. */
	public const REMIND_META = '_chartquill_review_prompt_after';

	/** Post meta marker preventing one post from being counted twice. */
	public const COUNTED_POST_META = '_chartquill_success_counted';

	/** Minimum distinct publications before the Home prompt is earned. */
	private const REVIEW_THRESHOLD = 3;

	/** Register local milestone and response hooks. */
	public static function boot(): void {
		add_action( 'transition_post_status', array( self::class, 'record_published_chart' ), 10, 3 );
		add_action( 'admin_post_chartquill_review_prompt', array( self::class, 'handle_prompt_response' ) );
	}

	/**
	 * Count one distinct post or page when it first reaches publish with a chart.
	 *
	 * @param string $new_status New post status.
	 * @param string $old_status Previous post status.
	 * @param object $post       Post-like WordPress object.
	 */
	public static function record_published_chart( string $new_status, string $old_status, object $post ): void {
		if ( 'publish' !== $new_status || 'publish' === $old_status ) {
			return;
		}

		$post_id   = isset( $post->ID ) ? (int) $post->ID : 0;
		$post_type = isset( $post->post_type ) && is_string( $post->post_type ) ? $post->post_type : '';
		$content   = isset( $post->post_content ) && is_string( $post->post_content ) ? $post->post_content : '';
		$user_id   = isset( $post->post_author ) ? (int) $post->post_author : 0;

		if (
			$post_id < 1 ||
			$user_id < 1 ||
			! in_array( $post_type, array( 'post', 'page' ), true ) ||
			! self::content_has_chart( $content ) ||
			'' !== (string) get_post_meta( $post_id, self::COUNTED_POST_META, true )
		) {
			return;
		}

		update_post_meta( $post_id, self::COUNTED_POST_META, '1' );
		$count = max( 0, (int) get_user_meta( $user_id, self::COUNT_META, true ) );
		update_user_meta( $user_id, self::COUNT_META, $count + 1 );
	}

	/** Determine whether the current user has earned and not dismissed the prompt. */
	public static function should_show_prompt( int $user_id = 0 ): bool {
		$user_id = $user_id > 0 ? $user_id : get_current_user_id();
		if ( $user_id < 1 || (int) get_user_meta( $user_id, self::COUNT_META, true ) < self::REVIEW_THRESHOLD ) {
			return false;
		}

		$state = (string) get_user_meta( $user_id, self::STATE_META, true );
		if ( in_array( $state, array( 'reviewed', 'dismissed' ), true ) ) {
			return false;
		}

		return (int) get_user_meta( $user_id, self::REMIND_META, true ) <= time();
	}

	/** Render the earned Home card without creating a global admin notice. */
	public static function render_prompt(): void {
		if ( ! self::should_show_prompt() ) {
			return;
		}
		?>
		<section class="chartquill-home__review" aria-labelledby="chartquill-review-heading">
			<div>
				<p class="chartquill-home__kicker"><?php esc_html_e( 'Three charts published', 'chartquill' ); ?></p>
				<h2 id="chartquill-review-heading"><?php esc_html_e( 'Is ChartQuill helping you communicate more clearly?', 'chartquill' ); ?></h2>
				<p><?php esc_html_e( 'A short WordPress.org review helps other publishers find the plugin. If something is getting in your way, choose help instead.', 'chartquill' ); ?></p>
			</div>
			<div class="chartquill-home__review-actions">
				<?php self::render_response_form( 'review', __( 'Leave a review', 'chartquill' ), 'button-primary' ); ?>
				<?php self::render_response_form( 'help', __( 'Get help', 'chartquill' ) ); ?>
				<?php self::render_response_form( 'later', __( 'Remind me later', 'chartquill' ) ); ?>
				<?php self::render_response_form( 'dismiss', __( 'Do not ask again', 'chartquill' ), 'button-link' ); ?>
			</div>
		</section>
		<?php
	}

	/** Handle an explicit response and return the user to an appropriate safe page. */
	public static function handle_prompt_response(): void {
		if ( ! current_user_can( 'edit_posts' ) ) {
			wp_die( esc_html__( 'You do not have permission to update this preference.', 'chartquill' ) );
		}

		check_admin_referer( 'chartquill_review_prompt' );
		$response = isset( $_POST['chartquill_response'] ) && is_string( $_POST['chartquill_response'] )
			? sanitize_key( wp_unslash( $_POST['chartquill_response'] ) )
			: '';
		$user_id  = get_current_user_id();
		$redirect = admin_url( 'admin.php?page=' . Admin_Home::PAGE_SLUG );

		switch ( $response ) {
			case 'review':
				update_user_meta( $user_id, self::STATE_META, 'reviewed' );
				$redirect = 'https://wordpress.org/support/plugin/chartquill/reviews/#new-post';
				break;
			case 'help':
				update_user_meta( $user_id, self::REMIND_META, time() + MONTH_IN_SECONDS );
				$redirect = admin_url( 'admin.php?page=chartquill-contact' );
				break;
			case 'later':
				update_user_meta( $user_id, self::REMIND_META, time() + MONTH_IN_SECONDS );
				break;
			case 'dismiss':
				update_user_meta( $user_id, self::STATE_META, 'dismissed' );
				break;
			default:
				break;
		}

		wp_redirect( esc_url_raw( $redirect ) ); // phpcs:ignore WordPress.Security.SafeRedirect.wp_redirect_wp_redirect -- The review destination is a fixed WordPress.org URL.
		exit;
	}

	/** Delete all locally stored activation-journey metadata. */
	public static function delete_all_metadata(): void {
		delete_metadata( 'user', 0, self::COUNT_META, '', true );
		delete_metadata( 'user', 0, self::STATE_META, '', true );
		delete_metadata( 'user', 0, self::REMIND_META, '', true );
		delete_metadata( 'post', 0, self::COUNTED_POST_META, '', true );
	}

	/** Determine whether block markup contains a ChartQuill chart. */
	private static function content_has_chart( string $content ): bool {
		if ( function_exists( 'has_block' ) ) {
			return has_block( 'chartquill/chart', $content );
		}

		return str_contains( $content, '<!-- wp:chartquill/chart' );
	}

	/** Render one nonce-protected prompt response form. */
	private static function render_response_form( string $response, string $label, string $button_class = 'button-secondary' ): void {
		?>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<input type="hidden" name="action" value="chartquill_review_prompt">
			<input type="hidden" name="chartquill_response" value="<?php echo esc_attr( $response ); ?>">
			<?php wp_nonce_field( 'chartquill_review_prompt' ); ?>
			<button type="submit" class="button <?php echo esc_attr( $button_class ); ?>"><?php echo esc_html( $label ); ?></button>
		</form>
		<?php
	}
}
