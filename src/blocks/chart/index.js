import { registerBlockType } from '@wordpress/blocks';

import metadata from './block.json';
import Edit from './edit';
import save from './save';
import { getNewChartDefaults } from './editor-settings';
import { registerChartVariations } from './variations';
import './style.scss';
import './responsive-accessibility.scss';

registerBlockType( metadata.name, {
	edit: Edit,
	save,
} );

registerChartVariations( getNewChartDefaults() );
