import { addFilter, applyFilters, removeFilter } from '@wordpress/hooks';

const EDITOR_CONTROL_EXTENSIONS_FILTER = 'chartquill.editorControlExtensions';

export function registerEditorControlExtension( id, component ) {
	if ( ! id || typeof component !== 'function' ) {
		return;
	}

	addFilter( EDITOR_CONTROL_EXTENSIONS_FILTER, id, ( extensions ) => [
		...extensions.filter( ( extension ) => extension.id !== id ),
		{ id, component },
	] );
}

export function getEditorControlExtensions() {
	return applyFilters( EDITOR_CONTROL_EXTENSIONS_FILTER, [] );
}

export function unregisterEditorControlExtension( id ) {
	removeFilter( EDITOR_CONTROL_EXTENSIONS_FILTER, id );
}
