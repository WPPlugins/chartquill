<?php
// This file is generated. Do not modify it manually.
return array(
	'chart' => array(
		'$schema' => 'https://schemas.wp.org/trunk/block.json',
		'apiVersion' => 3,
		'name' => 'chartquill/chart',
		'version' => '1.4.2',
		'title' => 'Chart',
		'category' => 'chartquill',
		'icon' => 'chart-bar',
		'description' => 'Create an accessible, responsive chart from pasted data.',
		'keywords' => array(
			'graph',
			'data',
			'visualization'
		),
		'textdomain' => 'chartquill',
		'attributes' => array(
			'chartTag' => array(
				'type' => 'string',
				'default' => ''
			),
			'chartSetupFamily' => array(
				'type' => 'string',
				'default' => ''
			),
			'chartSetupSubtype' => array(
				'type' => 'string',
				'default' => ''
			),
			'chartDocument' => array(
				'type' => 'object',
				'default' => array(
					'schemaVersion' => 2,
					'recipe' => array(
						'id' => 'bar',
						'version' => 1,
						'options' => array(
							'orientation' => 'vertical',
							'mode' => 'single'
						)
					),
					'data' => array(
						'columns' => array(
							array(
								'id' => 'category',
								'label' => 'Category',
								'type' => 'string'
							),
							array(
								'id' => 'value',
								'label' => 'Value',
								'type' => 'number'
							)
						),
						'rows' => array(
							array(
								'category' => 'Research',
								'value' => 42
							),
							array(
								'category' => 'Design',
								'value' => 68
							),
							array(
								'category' => 'Development',
								'value' => 91
							)
						)
					),
					'encoding' => array(
						'x' => 'category',
						'y' => 'value',
						'series' => null,
						'color' => null,
						'size' => null
					),
					'content' => array(
						'title' => 'Project activity',
						'summary' => 'Development has the highest activity in this sample dataset.',
						'source' => 'Sample data',
						'unit' => '',
						'isSample' => true
					),
					'formatting' => array(
						'schemaVersion' => 1,
						'valueStyle' => 'number',
						'currency' => 'USD',
						'decimalPlaces' => 'auto',
						'dateStyle' => 'medium'
					),
					'scales' => array(
						'schemaVersion' => 1,
						'x' => array(
							'type' => 'auto',
							'minimum' => null,
							'maximum' => null,
							'tickDensity' => 'auto'
						),
						'y' => array(
							'type' => 'auto',
							'minimum' => null,
							'maximum' => null,
							'tickDensity' => 'auto'
						),
						'color' => array(
							'scheme' => 'blues',
							'reverse' => false,
							'midpoint' => null
						)
					),
					'transforms' => array(
						'schemaVersion' => 1,
						'categoryOrder' => 'original',
						'histogram' => array(
							'thresholds' => 'auto',
							'normalization' => 'count',
							'cumulative' => false,
							'showMean' => false,
							'showMedian' => false
						),
						'heatmap' => array(
							'showCellValues' => false
						),
						'regression' => array(
							'showConfidence' => false
						)
					),
					'presentation' => array(
						'schemaVersion' => 1,
						'showGrid' => true,
						'showValues' => false,
						'legendPosition' => 'top',
						'height' => 'auto',
						'barGap' => 'normal',
						'barRadius' => 'none',
						'lineCurve' => 'linear',
						'lineWidth' => 'regular',
						'pointSize' => 'medium',
						'pieLabelStyle' => 'percentage'
					),
					'appearance' => array(
						'colorMode' => 'single',
						'color' => null,
						'palette' => 'chartquill-default',
						'overrides' => array(
							
						),
						'markOverrides' => array(
							
						),
						'conditionalRules' => array(
							
						)
					),
					'annotations' => array(
						'schemaVersion' => 1,
						'referenceLines' => array(
							
						),
						'callouts' => array(
							
						),
						'ranges' => array(
							
						),
						'directLabels' => false
					)
				)
			)
		),
		'supports' => array(
			'align' => array(
				'wide',
				'full'
			),
			'anchor' => true,
			'html' => false,
			'color' => array(
				'background' => true,
				'text' => true
			),
			'spacing' => array(
				'margin' => true,
				'padding' => true
			)
		),
		'example' => array(
			
		),
		'editorScript' => 'file:./index.js',
		'editorStyle' => 'file:./index.css',
		'style' => 'file:./style-index.css',
		'viewScript' => 'file:./view.js',
		'render' => 'file:./render.php'
	),
	'data-table' => array(
		'$schema' => 'https://schemas.wp.org/trunk/block.json',
		'apiVersion' => 3,
		'name' => 'chartquill/data-table',
		'version' => '1.0.5',
		'title' => 'Chart Data Table',
		'category' => 'chartquill',
		'icon' => 'editor-table',
		'description' => 'Display the accessible data table from a ChartQuill chart.',
		'keywords' => array(
			'chart',
			'data',
			'table'
		),
		'textdomain' => 'chartquill',
		'attributes' => array(
			'chartTag' => array(
				'type' => 'string',
				'default' => ''
			),
			'chartDocumentSnapshot' => array(
				'type' => 'object'
			),
			'caption' => array(
				'type' => 'string',
				'default' => ''
			),
			'presentation' => array(
				'type' => 'object',
				'default' => array(
					'schemaVersion' => 1,
					'showCaption' => true,
					'density' => 'comfortable'
				)
			)
		),
		'supports' => array(
			'align' => array(
				'wide',
				'full'
			),
			'anchor' => true,
			'html' => false,
			'color' => array(
				'background' => true,
				'text' => true
			),
			'spacing' => array(
				'margin' => true,
				'padding' => true
			)
		),
		'example' => array(
			'attributes' => array(
				'chartTag' => '__inserter-preview__'
			),
			'viewportWidth' => 700
		),
		'styles' => array(
			array(
				'name' => 'minimal',
				'label' => 'Minimal',
				'isDefault' => true
			),
			array(
				'name' => 'grid',
				'label' => 'Grid'
			),
			array(
				'name' => 'stripes',
				'label' => 'Striped rows'
			)
		),
		'editorScript' => 'file:./index.js',
		'editorStyle' => 'file:./index.css',
		'style' => 'file:./style-index.css',
		'render' => 'file:./render.php'
	)
);
