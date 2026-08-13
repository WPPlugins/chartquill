<?php
/**
 * Server-side ChartDocument normalization.
 *
 * @package ChartQuill
 */

declare(strict_types=1);

namespace ChartQuill;

defined( 'ABSPATH' ) || exit;

/**
 * Keeps dynamic rendering safe when block attributes are malformed or old.
 */
final class Chart_Document {
	/**
	 * Pre-recipe-object document schema.
	 */
	private const LEGACY_SCHEMA_VERSION = 1;

	/**
	 * Current public document schema.
	 */
	private const SCHEMA_VERSION = 2;

	/**
	 * Create the initial vertical-bar document.
	 *
	 * @return array<string, mixed>
	 */
	public static function get_default(): array {
		return array(
			'schemaVersion' => self::SCHEMA_VERSION,
			'recipe'        => array(
				'id'      => 'bar',
				'version' => 1,
				'options' => array(
					'orientation' => 'vertical',
					'mode'        => 'single',
				),
			),
			'data'          => array(
				'columns' => array(
					array(
						'id'    => 'category',
						'label' => 'Category',
						'type'  => 'string',
					),
					array(
						'id'    => 'value',
						'label' => 'Value',
						'type'  => 'number',
					),
				),
				'rows'    => array(
					array(
						'category' => 'Research',
						'value'    => 42,
					),
					array(
						'category' => 'Design',
						'value'    => 68,
					),
					array(
						'category' => 'Development',
						'value'    => 91,
					),
				),
			),
			'encoding'      => array(
				'x'      => 'category',
				'y'      => 'value',
				'series' => null,
				'color'  => null,
				'size'   => null,
			),
			'content'       => array(
				'title'    => 'Project activity',
				'summary'  => 'Development has the highest activity in this sample dataset.',
				'source'   => 'Sample data',
				'unit'     => '',
				'isSample' => true,
			),
			'formatting'    => array(
				'schemaVersion' => 1,
				'valueStyle'    => 'number',
				'currency'      => 'USD',
				'decimalPlaces' => 'auto',
				'dateStyle'     => 'medium',
			),
			'scales'        => array(
				'schemaVersion' => 1,
				'x'             => self::default_axis_scale(),
				'y'             => self::default_axis_scale(),
				'color'         => array(
					'scheme'   => 'blues',
					'reverse'  => false,
					'midpoint' => null,
				),
			),
			'transforms'    => array(
				'schemaVersion' => 1,
				'categoryOrder' => 'original',
				'histogram'     => array(
					'thresholds'    => 'auto',
					'normalization' => 'count',
					'cumulative'    => false,
					'showMean'      => false,
					'showMedian'    => false,
				),
				'heatmap'       => array(
					'showCellValues' => false,
				),
				'regression'    => array(
					'showConfidence' => false,
				),
			),
			'presentation'  => array(
				'schemaVersion'  => 1,
				'showGrid'       => true,
				'showValues'     => false,
				'legendPosition' => 'top',
				'height'         => 'auto',
				'barGap'         => 'normal',
				'barRadius'      => 'none',
				'lineCurve'      => 'linear',
				'lineWidth'      => 'regular',
				'pointSize'      => 'medium',
				'pieLabelStyle'  => 'percentage',
			),
			'appearance'    => array(
				'colorMode'        => 'single',
				'color'            => null,
				'palette'          => 'chartquill-default',
				'overrides'        => array(),
				'markOverrides'    => array(),
				'conditionalRules' => array(),
			),
			'annotations'   => array(
				'schemaVersion'  => 1,
				'referenceLines' => array(),
				'callouts'       => array(),
				'ranges'         => array(),
				'directLabels'   => false,
			),
		);
	}

	/**
	 * Whether this runtime understands the supplied schema.
	 *
	 * Documents without a schema version are treated as the pre-release v1
	 * shape. Unknown versions must not be silently rewritten.
	 *
	 * @param array<string, mixed> $value Candidate ChartDocument.
	 */
	public static function is_supported( array $value ): bool {
		if ( ! array_key_exists( 'schemaVersion', $value ) ) {
			return true;
		}

		return is_int( $value['schemaVersion'] )
			&& in_array( $value['schemaVersion'], array( self::LEGACY_SCHEMA_VERSION, self::SCHEMA_VERSION ), true );
	}

	/**
	 * Normalize untrusted block attributes.
	 *
	 * @param array<string, mixed> $value Candidate ChartDocument.
	 * @return array<string, mixed>
	 */
	public static function normalize( array $value ): array {
		$default               = self::get_default();
		$source_schema_version = isset( $value['schemaVersion'] ) && is_int( $value['schemaVersion'] )
			? $value['schemaVersion']
			: self::LEGACY_SCHEMA_VERSION;
		$schema_version        = in_array(
			$source_schema_version,
			array( self::LEGACY_SCHEMA_VERSION, self::SCHEMA_VERSION ),
			true
		)
			? self::SCHEMA_VERSION
			: $source_schema_version;
		$recipe                = self::normalize_recipe( $value['recipe'] ?? null, $source_schema_version );
		$data                  = isset( $value['data'] ) && is_array( $value['data'] ) ? $value['data'] : array();
		$columns               = isset( $data['columns'] ) && is_array( $data['columns'] ) ? $data['columns'] : array();

		if ( count( $columns ) < 2 ) {
			$columns = $default['data']['columns'];
		}

		$normalized_columns = array();
		$column_sources     = array();
		$used_ids           = array();

		foreach ( $columns as $index => $column ) {
			if ( ! is_array( $column ) ) {
				continue;
			}

			$label     = isset( $column['label'] ) && is_string( $column['label'] ) ? trim( $column['label'] ) : '';
			$source_id = isset( $column['id'] ) && is_string( $column['id'] ) ? trim( $column['id'] ) : '';
			$type      = isset( $column['type'] ) && in_array( $column['type'], array( 'string', 'number', 'date' ), true )
				? $column['type']
				: 'string';

			if ( '' === $label ) {
				$label = 'Column ' . ( (int) $index + 1 );
			}

			if ( '' === $source_id ) {
				$source_id = $label;
			}

			$normalized_columns[] = array(
				'id'    => self::column_id( $source_id, (int) $index, $used_ids ),
				'label' => $label,
				'type'  => $type,
			);
			$column_sources[]     = $source_id;
		}

		if ( count( $normalized_columns ) < 2 ) {
			$normalized_columns = $default['data']['columns'];
			$column_sources     = array( 'category', 'value' );
		}

		$rows            = isset( $data['rows'] ) && is_array( $data['rows'] ) ? $data['rows'] : array();
		$normalized_rows = array();

		foreach ( $rows as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}

			$normalized_row = array();

			foreach ( $normalized_columns as $index => $column ) {
				$id        = $column['id'];
				$source_id = $column_sources[ $index ] ?? $id;

				if ( array_key_exists( $id, $row ) ) {
					$cell_value = $row[ $id ];
				} elseif ( array_key_exists( $source_id, $row ) ) {
					$cell_value = $row[ $source_id ];
				} else {
					$cell_value = '';
				}

				$normalized_row[ $id ] = self::coerce_value( $cell_value, $column['type'] );
			}

			$normalized_rows[] = $normalized_row;
		}

		$column_ids       = array_column( $normalized_columns, 'id' );
		$encoding         = isset( $value['encoding'] ) && is_array( $value['encoding'] ) ? $value['encoding'] : array();
		$requested_x      = self::encoding_id( $encoding['x'] ?? null, $normalized_columns, $column_sources );
		$requested_y      = self::encoding_id( $encoding['y'] ?? null, $normalized_columns, $column_sources );
		$requested_series = self::encoding_id( $encoding['series'] ?? null, $normalized_columns, $column_sources );
		$requested_color  = self::encoding_id( $encoding['color'] ?? null, $normalized_columns, $column_sources );
		$requested_size   = self::encoding_id( $encoding['size'] ?? null, $normalized_columns, $column_sources );
		$is_heatmap       = 'heatmap' === $recipe['id'];
		$x                = null !== $requested_x ? $requested_x : $column_ids[0];
		$numeric_ids      = array_values(
			array_map(
				static fn ( array $column ): string => $column['id'],
				array_filter(
					$normalized_columns,
					static fn ( array $column ): bool => 'number' === $column['type']
				)
			)
		);
		$y                = null !== $requested_y && ( $is_heatmap || in_array( $requested_y, $numeric_ids, true ) )
			? $requested_y
			: ( $is_heatmap ? ( $column_ids[1] ?? $column_ids[0] ) : ( $numeric_ids[0] ?? $column_ids[1] ) );
		$series           = null !== $requested_series && $requested_series !== $x && $requested_series !== $y
			? $requested_series
			: null;
		$color            = null !== $requested_color && in_array( $requested_color, $numeric_ids, true )
			? $requested_color
			: ( $is_heatmap ? ( $numeric_ids[0] ?? null ) : $requested_color );
		$size             = null !== $requested_size && in_array( $requested_size, $numeric_ids, true )
			? $requested_size : null;
		$annotations      = isset( $value['annotations'] ) && is_array( $value['annotations'] ) ? $value['annotations'] : array();

		$content      = isset( $value['content'] ) && is_array( $value['content'] ) ? $value['content'] : array();
		$presentation = isset( $value['presentation'] ) && is_array( $value['presentation'] ) ? $value['presentation'] : array();
		$appearance   = isset( $value['appearance'] ) && is_array( $value['appearance'] ) ? $value['appearance'] : array();
		$formatting   = isset( $value['formatting'] ) && is_array( $value['formatting'] ) ? $value['formatting'] : array();
		$scales       = isset( $value['scales'] ) && is_array( $value['scales'] ) ? $value['scales'] : array();
		$transforms   = isset( $value['transforms'] ) && is_array( $value['transforms'] ) ? $value['transforms'] : array();

		$color_mode = trim( self::string_value( $appearance, 'colorMode', 'single' ) );
		$palette    = trim( self::string_value( $appearance, 'palette', 'chartquill-default' ) );

		$normalized_appearance                     = $appearance;
		$normalized_appearance['colorMode']        = '' !== $color_mode ? $color_mode : 'single';
		$normalized_appearance['color']            = self::hex_color_value( $appearance['color'] ?? null );
		$normalized_appearance['palette']          = '' !== $palette ? $palette : 'chartquill-default';
		$normalized_appearance['markOverrides']    = self::normalize_color_overrides( $appearance['markOverrides'] ?? array(), 32 );
		$normalized_appearance['conditionalRules'] = self::normalize_color_rules( $appearance['conditionalRules'] ?? array() );
		$normalized_appearance['overrides']        = self::normalize_color_overrides( $appearance['overrides'] ?? array() );

		$normalized_encoding           = $encoding;
		$normalized_encoding['x']      = $x;
		$normalized_encoding['y']      = $y;
		$normalized_encoding['series'] = $series;
		$normalized_encoding['color']  = $color;
		$normalized_encoding['size']   = $size;

		$normalized_content             = $content;
		$normalized_content['title']    = self::string_value( $content, 'title' );
		$normalized_content['summary']  = self::string_value( $content, 'summary' );
		$normalized_content['source']   = self::string_value( $content, 'source' );
		$normalized_content['unit']     = self::string_value( $content, 'unit' );
		$normalized_content['isSample'] = self::boolean_value( $content, 'isSample', false );

		$normalized_formatting   = self::normalize_formatting( $formatting );
		$normalized_scales       = self::normalize_scales( $scales );
		$normalized_transforms   = self::normalize_transforms( $transforms );
		$normalized_presentation = self::normalize_presentation( $presentation );

		$normalized_annotations                   = $annotations;
		$normalized_annotations['schemaVersion']  = 1;
		$normalized_annotations['callouts']       = self::normalize_callouts( $annotations['callouts'] ?? array() );
		$normalized_annotations['ranges']         = self::normalize_ranges( $annotations['ranges'] ?? array() );
		$normalized_annotations['directLabels']   = self::boolean_value( $annotations, 'directLabels', false );
		$normalized_annotations['referenceLines'] = self::normalize_reference_lines( $annotations['referenceLines'] ?? array() );

		return array(
			'schemaVersion' => $schema_version,
			'recipe'        => $recipe,
			'data'          => array(
				'columns' => $normalized_columns,
				'rows'    => $normalized_rows,
			),
			'encoding'      => $normalized_encoding,
			'content'       => $normalized_content,
			'formatting'    => $normalized_formatting,
			'scales'        => $normalized_scales,
			'transforms'    => $normalized_transforms,
			'presentation'  => $normalized_presentation,
			'appearance'    => $normalized_appearance,
			'annotations'   => $normalized_annotations,
		);
	}

	/**
	 * Create a stable, unique ASCII column ID.
	 *
	 * @param string              $label Column identifier or label.
	 * @param int                 $index Zero-based column index.
	 * @param array<string, bool> $used_ids IDs already assigned.
	 */
	private static function column_id( string $label, int $index, array &$used_ids ): string {
		$base = preg_replace( '/[^a-z0-9]+/', '-', strtolower( $label ) );
		$base = is_string( $base ) ? trim( $base, '-' ) : '';

		if ( '' === $base ) {
			$base = 'column-' . ( $index + 1 );
		}

		$id     = $base;
		$suffix = 2;

		while ( isset( $used_ids[ $id ] ) ) {
			$id = $base . '-' . $suffix;
			++$suffix;
		}

		$used_ids[ $id ] = true;
		return $id;
	}

	/**
	 * Resolve an original or normalized column ID.
	 *
	 * @param mixed                       $requested_id Requested encoding value.
	 * @param array<int, array<string, string>> $columns Normalized columns.
	 * @param array<int, string>          $sources Original column IDs.
	 */
	private static function encoding_id( $requested_id, array $columns, array $sources ): ?string {
		if ( ! is_string( $requested_id ) ) {
			return null;
		}

		foreach ( $columns as $index => $column ) {
			if ( $column['id'] === $requested_id || ( $sources[ $index ] ?? null ) === $requested_id ) {
				return $column['id'];
			}
		}

		return null;
	}

	/**
	 * Migrate legacy recipe strings and normalize the schema-v2 recipe object.
	 *
	 * Unknown recipe IDs and options are retained so missing extensions or
	 * newer plugin versions cannot silently turn a chart into a bar chart.
	 *
	 * @param mixed $value Recipe value.
	 * @param int   $source_schema_version Source document schema.
	 * @return array{id: string, version: int, options: array<string, mixed>}
	 */
	private static function normalize_recipe( $value, int $source_schema_version ): array {
		$default = self::get_default()['recipe'];

		if ( self::LEGACY_SCHEMA_VERSION === $source_schema_version ) {
			$legacy_recipe = is_string( $value ) ? trim( $value ) : 'vertical-bar';

			if ( '' === $legacy_recipe || 'vertical-bar' === $legacy_recipe ) {
				return $default;
			}

			return array(
				'id'      => $legacy_recipe,
				'version' => 1,
				'options' => array(),
			);
		}

		$candidate     = is_array( $value ) ? $value : array();
		$string_recipe = is_string( $value ) ? trim( $value ) : '';
		$id            = isset( $candidate['id'] ) && is_string( $candidate['id'] )
			? trim( $candidate['id'] )
			: $string_recipe;
		$version       = isset( $candidate['version'] ) && is_int( $candidate['version'] ) && $candidate['version'] > 0
			? $candidate['version']
			: 1;
		$options       = isset( $candidate['options'] ) && is_array( $candidate['options'] )
			? $candidate['options']
			: array();

		if ( '' === $id ) {
			$id = 'bar';
		}

		$option_defaults = array(
			'bar'       => array(
				'orientation' => 'vertical',
				'mode'        => 'single',
			),
			'heatmap'   => array(
				'mode' => 'heatmap',
			),
			'histogram' => array(
				'mode' => 'histogram',
			),
			'line'      => array(
				'mode'       => 'line',
				'xScale'     => 'auto',
				'showPoints' => true,
			),
			'scatter'   => array(
				'mode' => 'points',
			),
			'pie'       => array(
				'mode' => 'pie',
			),
		);

		if ( isset( $option_defaults[ $id ] ) ) {
			$options = array_merge( $option_defaults[ $id ], $options );

			foreach ( $option_defaults[ $id ] as $key => $fallback ) {
				$candidate_value = $options[ $key ] ?? null;

				if ( is_string( $fallback ) ) {
					$candidate_value = is_string( $candidate_value ) ? trim( $candidate_value ) : '';
					$options[ $key ] = '' !== $candidate_value ? $candidate_value : $fallback;
				} elseif ( ! is_bool( $candidate_value ) ) {
					$options[ $key ] = $fallback;
				}
			}
		}

		return array(
			'id'      => $id,
			'version' => $version,
			'options' => $options,
		);
	}

	/**
	 * Normalize one cell according to its declared column type.
	 *
	 * @param mixed  $value Cell value.
	 * @param string $type Column type.
	 * @return float|int|string|null
	 */
	private static function coerce_value( $value, string $type ) {
		if ( 'number' === $type ) {
			if ( ! is_scalar( $value ) ) {
				return null;
			}

			$number_value = str_replace( ',', '', trim( (string) $value ) );

			if ( '' === $number_value || ! is_numeric( $number_value ) ) {
				return null;
			}

			$number = (float) $number_value;
			return floor( $number ) === $number && $number <= PHP_INT_MAX && $number >= PHP_INT_MIN
				? (int) $number
				: $number;
		}

		if ( 'date' === $type ) {
			if ( ! is_scalar( $value ) ) {
				return '';
			}

			$string_value = trim( (string) $value );
			return '' !== $string_value && false !== strtotime( $string_value ) ? $string_value : '';
		}

		return is_scalar( $value ) ? (string) $value : '';
	}

	/**
	 * Normalize premium series overrides while keeping common storage safe.
	 *
	 * @param mixed $value Candidate overrides.
	 * @return array<int, array{key: string, color: string}>
	 */
	private static function normalize_color_overrides( $value, int $limit = 16 ): array {
		if ( ! is_array( $value ) ) {
			return array();
		}

		$normalized = array();

		foreach ( $value as $override ) {
			if ( ! is_array( $override ) || ! isset( $override['key'] ) || ! is_string( $override['key'] ) ) {
				continue;
			}

			$key   = substr( trim( $override['key'] ), 0, 240 );
			$color = self::hex_color_value( $override['color'] ?? null );

			if ( '' === $key || null === $color ) {
				continue;
			}

			$normalized[] = array(
				'key'   => $key,
				'color' => $color,
			);

			if ( count( $normalized ) === $limit ) {
				break;
			}
		}

		return $normalized;
	}

	/**
	 * Normalize premium conditional-colour rules while keeping common storage safe.
	 *
	 * @param mixed $value Candidate rules.
	 * @return array<int, array{operator: string, value: float|int, maximum: float|int, color: string}>
	 */
	private static function normalize_color_rules( $value ): array {
		if ( ! is_array( $value ) ) {
			return array();
		}

		$operators  = array( 'greater-than', 'greater-than-or-equal', 'less-than', 'less-than-or-equal', 'between', 'positive', 'negative' );
		$normalized = array();

		foreach ( $value as $rule ) {
			if ( ! is_array( $rule ) ) {
				continue;
			}

			$operator  = self::allowed_value( $rule['operator'] ?? null, $operators, 'greater-than' );
			$value_one = self::finite_number( $rule['value'] ?? 0 ) ?? 0;
			$value_two = self::finite_number( $rule['maximum'] ?? $value_one ) ?? $value_one;
			$color     = self::hex_color_value( $rule['color'] ?? null );

			if ( null === $color ) {
				continue;
			}

			$normalized[] = array(
				'operator' => $operator,
				'value'    => min( $value_one, $value_two ),
				'maximum'  => max( $value_one, $value_two ),
				'color'    => $color,
			);

			if ( 4 === count( $normalized ) ) {
				break;
			}
		}

		return $normalized;
	}

	/**
	 * Normalize a numeric or categorical plot coordinate.
	 *
	 * @param mixed $value Candidate coordinate.
	 * @return float|int|string|null
	 */
	private static function normalize_coordinate( $value ) {
		$number = self::finite_number( $value );
		if ( null !== $number ) {
			return $number;
		}

		if ( ! is_scalar( $value ) ) {
			return null;
		}

		$value = substr( trim( (string) $value ), 0, 120 );
		return '' === $value ? null : $value;
	}

	/**
	 * Normalize premium editorial callouts.
	 *
	 * @param mixed $value Candidate callouts.
	 * @return array<int, array<string, mixed>>
	 */
	private static function normalize_callouts( $value ): array {
		if ( ! is_array( $value ) ) {
			return array();
		}

		$normalized = array();
		foreach ( $value as $callout ) {
			if ( ! is_array( $callout ) ) {
				continue;
			}

			$x     = self::normalize_coordinate( $callout['x'] ?? null );
			$y     = self::finite_number( $callout['y'] ?? null );
			$label = substr( trim( self::string_value( $callout, 'label' ) ), 0, 120 );
			if ( null === $x || null === $y || '' === $label ) {
				continue;
			}

			$normalized[] = array(
				'pointKey' => substr( trim( self::string_value( $callout, 'pointKey' ) ), 0, 240 ),
				'x'        => $x,
				'y'        => $y,
				'label'    => $label,
				'color'    => self::hex_color_value( $callout['color'] ?? null ) ?? '#8b0000',
			);

			if ( 6 === count( $normalized ) ) {
				break;
			}
		}

		return $normalized;
	}

	/**
	 * Normalize premium shaded value ranges.
	 *
	 * @param mixed $value Candidate ranges.
	 * @return array<int, array<string, mixed>>
	 */
	private static function normalize_ranges( $value ): array {
		if ( ! is_array( $value ) ) {
			return array();
		}

		$normalized = array();
		foreach ( $value as $range ) {
			if ( ! is_array( $range ) ) {
				continue;
			}

			$start = self::normalize_coordinate( $range['start'] ?? null );
			$end   = self::normalize_coordinate( $range['end'] ?? null );
			if ( null === $start || null === $end ) {
				continue;
			}

			$normalized[] = array(
				'axis'  => isset( $range['axis'] ) && 'x' === $range['axis'] ? 'x' : 'y',
				'start' => $start,
				'end'   => $end,
				'label' => substr( trim( self::string_value( $range, 'label' ) ), 0, 120 ),
				'color' => self::hex_color_value( $range['color'] ?? null ) ?? '#0b57a4',
			);

			if ( 4 === count( $normalized ) ) {
				break;
			}
		}

		return $normalized;
	}
	/**
	 * Normalize reference-line data without requiring premium code.
	 *
	 * @param mixed $value Candidate reference lines.
	 * @return array<int, array{axis: string, value: float|int, label: string, color: string}>
	 */
	private static function normalize_reference_lines( $value ): array {
		if ( ! is_array( $value ) ) {
			return array();
		}

		$normalized = array();

		foreach ( $value as $line ) {
			if ( ! is_array( $line ) || ! isset( $line['value'] ) || ! is_numeric( $line['value'] ) ) {
				continue;
			}

			$number = (float) $line['value'];

			if ( ! is_finite( $number ) ) {
				continue;
			}

			$normalized[] = array(
				'axis'  => isset( $line['axis'] ) && 'x' === $line['axis'] ? 'x' : 'y',
				'value' => floor( $number ) === $number ? (int) $number : $number,
				'label' => isset( $line['label'] ) && is_string( $line['label'] ) ? substr( $line['label'], 0, 120 ) : '',
				'color' => self::hex_color_value( $line['color'] ?? null ) ?? '#8b0000',
			);

			if ( 4 === count( $normalized ) ) {
				break;
			}
		}

		return $normalized;
	}

	/**
	 * Default options for one quantitative axis.
	 *
	 * @return array<string, mixed>
	 */
	private static function default_axis_scale(): array {
		return array(
			'type'        => 'auto',
			'minimum'     => null,
			'maximum'     => null,
			'tickDensity' => 'auto',
		);
	}

	/**
	 * Normalize shared number and date formatting.
	 *
	 * @param array<string, mixed> $input Candidate formatting.
	 * @return array<string, mixed>
	 */
	private static function normalize_formatting( array $input ): array {
		$currency = isset( $input['currency'] ) && is_string( $input['currency'] )
			? strtoupper( trim( $input['currency'] ) ) : 'USD';
		$decimals = isset( $input['decimalPlaces'] ) && is_int( $input['decimalPlaces'] )
			&& $input['decimalPlaces'] >= 0 && $input['decimalPlaces'] <= 4
			? $input['decimalPlaces'] : 'auto';

		$input['schemaVersion'] = 1;
		$input['valueStyle']    = self::allowed_value( $input['valueStyle'] ?? null, array( 'number', 'compact', 'currency', 'percent' ), 'number' );
		$input['currency']      = 1 === preg_match( '/^[A-Z]{3}$/', $currency ) ? $currency : 'USD';
		$input['decimalPlaces'] = $decimals;
		$input['dateStyle']     = self::allowed_value( $input['dateStyle'] ?? null, array( 'short', 'medium', 'long' ), 'medium' );

		return $input;
	}

	/**
	 * Normalize one quantitative axis scale.
	 *
	 * @param mixed $value Candidate axis scale.
	 * @return array<string, mixed>
	 */
	private static function normalize_axis_scale( $value ): array {
		$input   = is_array( $value ) ? $value : array();
		$minimum = self::finite_number( $input['minimum'] ?? null );
		$maximum = self::finite_number( $input['maximum'] ?? null );

		if ( null !== $minimum && null !== $maximum && $maximum <= $minimum ) {
			$maximum = null;
		}

		return array(
			'type'        => self::allowed_value( $input['type'] ?? null, array( 'auto', 'linear', 'log', 'symlog' ), 'auto' ),
			'minimum'     => $minimum,
			'maximum'     => $maximum,
			'tickDensity' => self::allowed_value( $input['tickDensity'] ?? null, array( 'auto', 'sparse', 'dense' ), 'auto' ),
		);
	}

	/**
	 * Normalize axis and colour scales.
	 *
	 * @param array<string, mixed> $input Candidate scales.
	 * @return array<string, mixed>
	 */
	private static function normalize_scales( array $input ): array {
		$color = isset( $input['color'] ) && is_array( $input['color'] ) ? $input['color'] : array();

		$color['scheme']   = self::allowed_value( $color['scheme'] ?? null, array( 'blues', 'greens', 'oranges', 'purples', 'viridis', 'rdbu' ), 'blues' );
		$color['reverse']  = self::boolean_value( $color, 'reverse', false );
		$color['midpoint'] = self::finite_number( $color['midpoint'] ?? null );

		$input['schemaVersion'] = 1;
		$input['x']             = self::normalize_axis_scale( $input['x'] ?? null );
		$input['y']             = self::normalize_axis_scale( $input['y'] ?? null );
		$input['color']         = $color;

		return $input;
	}

	/**
	 * Normalize shared transforms.
	 *
	 * @param array<string, mixed> $input Candidate transforms.
	 * @return array<string, mixed>
	 */
	private static function normalize_transforms( array $input ): array {
		$histogram  = isset( $input['histogram'] ) && is_array( $input['histogram'] ) ? $input['histogram'] : array();
		$heatmap    = isset( $input['heatmap'] ) && is_array( $input['heatmap'] ) ? $input['heatmap'] : array();
		$thresholds = isset( $histogram['thresholds'] ) && is_int( $histogram['thresholds'] )
			&& $histogram['thresholds'] >= 4 && $histogram['thresholds'] <= 50
			? $histogram['thresholds'] : 'auto';

		$histogram['thresholds']      = $thresholds;
		$histogram['normalization']   = self::allowed_value( $histogram['normalization'] ?? null, array( 'count', 'percent' ), 'count' );
		$histogram['cumulative']      = self::boolean_value( $histogram, 'cumulative', false );
		$histogram['showMean']        = self::boolean_value( $histogram, 'showMean', false );
		$histogram['showMedian']      = self::boolean_value( $histogram, 'showMedian', false );
		$heatmap['showCellValues']    = self::boolean_value( $heatmap, 'showCellValues', false );
		$regression                   = isset( $input['regression'] ) && is_array( $input['regression'] ) ? $input['regression'] : array();
		$regression['showConfidence'] = self::boolean_value( $regression, 'showConfidence', false );

		$input['schemaVersion'] = 1;
		$input['categoryOrder'] = self::allowed_value( $input['categoryOrder'] ?? null, array( 'original', 'alphabetical', 'value-ascending', 'value-descending' ), 'original' );
		$input['histogram']     = $histogram;
		$input['regression']    = $regression;
		$input['heatmap']       = $heatmap;

		return $input;
	}

	/**
	 * Normalize shared layout and mark presentation.
	 *
	 * @param array<string, mixed> $input Candidate presentation.
	 * @return array<string, mixed>
	 */
	private static function normalize_presentation( array $input ): array {
		$input['schemaVersion']  = 1;
		$input['showGrid']       = self::boolean_value( $input, 'showGrid', true );
		$input['showValues']     = self::boolean_value( $input, 'showValues', false );
		$input['legendPosition'] = self::allowed_value( $input['legendPosition'] ?? null, array( 'top', 'bottom', 'hidden' ), 'top' );
		$input['height']         = self::allowed_value( $input['height'] ?? null, array( 'auto', 'compact', 'medium', 'tall' ), 'auto' );
		$input['barGap']         = self::allowed_value( $input['barGap'] ?? null, array( 'compact', 'normal', 'wide' ), 'normal' );
		$input['barRadius']      = self::allowed_value( $input['barRadius'] ?? null, array( 'none', 'subtle', 'rounded' ), 'none' );
		$input['lineCurve']      = self::allowed_value( $input['lineCurve'] ?? null, array( 'linear', 'step', 'monotone-x' ), 'linear' );
		$input['lineWidth']      = self::allowed_value( $input['lineWidth'] ?? null, array( 'thin', 'regular', 'bold' ), 'regular' );
		$input['pointSize']      = self::allowed_value( $input['pointSize'] ?? null, array( 'small', 'medium', 'large' ), 'medium' );
		$input['pieLabelStyle']  = self::allowed_value( $input['pieLabelStyle'] ?? null, array( 'percentage', 'value' ), 'percentage' );

		return $input;
	}

	/**
	 * Return a candidate string when it is allowlisted.
	 *
	 * @param mixed             $value Candidate value.
	 * @param array<int,string> $allowed Allowed values.
	 * @param string            $fallback Fallback value.
	 */
	private static function allowed_value( $value, array $allowed, string $fallback ): string {
		return is_string( $value ) && in_array( $value, $allowed, true ) ? $value : $fallback;
	}

	/**
	 * Convert a finite numeric value without retaining NaN or infinity.
	 *
	 * @param mixed $value Candidate value.
	 * @return int|float|null
	 */
	private static function finite_number( $value ) {
		if ( null === $value || '' === $value || ! is_numeric( $value ) ) {
			return null;
		}

		$number = (float) $value;
		if ( ! is_finite( $number ) ) {
			return null;
		}

		return floor( $number ) === $number ? (int) $number : $number;
	}
	/**
	 * Read a string from a section.
	 *
	 * @param array<string, mixed> $section Section values.
	 * @param string               $key Section key.
	 * @param string               $fallback Default value.
	 */
	private static function string_value( array $section, string $key, string $fallback = '' ): string {
		return isset( $section[ $key ] ) && is_string( $section[ $key ] ) ? $section[ $key ] : $fallback;
	}

	/**
	 * Normalize a user-selected bar color without accepting arbitrary CSS.
	 *
	 * @param mixed $value Candidate color.
	 */
	private static function hex_color_value( $value ): ?string {
		if ( ! is_string( $value ) ) {
			return null;
		}

		$color = strtolower( trim( $value ) );
		return 1 === preg_match( '/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/', $color )
			? $color
			: null;
	}

	/**
	 * Read a boolean from a section.
	 *
	 * @param array<string, mixed> $section Section values.
	 * @param string               $key Section key.
	 * @param bool                 $fallback Default value.
	 */
	private static function boolean_value( array $section, string $key, bool $fallback ): bool {
		return isset( $section[ $key ] ) && is_bool( $section[ $key ] ) ? $section[ $key ] : $fallback;
	}
}
