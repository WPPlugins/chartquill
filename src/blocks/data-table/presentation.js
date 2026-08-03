export const TABLE_PRESENTATION_SCHEMA_VERSION = 1;

export const TABLE_STYLE_DEFINITIONS = Object.freeze( [
	Object.freeze( { name: 'minimal' } ),
	Object.freeze( { name: 'grid' } ),
	Object.freeze( { name: 'stripes' } ),
] );

const TABLE_DENSITIES = new Set( [ 'comfortable', 'compact' ] );

function isObject( value ) {
	return Boolean(
		value && typeof value === 'object' && ! Array.isArray( value )
	);
}

export function normalizeTablePresentation( value ) {
	const input = isObject( value ) ? value : {};

	return {
		schemaVersion: TABLE_PRESENTATION_SCHEMA_VERSION,
		showCaption:
			typeof input.showCaption === 'boolean' ? input.showCaption : true,
		density: TABLE_DENSITIES.has( input.density )
			? input.density
			: 'comfortable',
	};
}

export function getTableStyleDefinition( styleName ) {
	return (
		TABLE_STYLE_DEFINITIONS.find(
			( definition ) => definition.name === styleName
		) || TABLE_STYLE_DEFINITIONS[ 0 ]
	);
}

export function getTableStyleName( className = '' ) {
	const styleClass = String( className )
		.split( /\s+/ )
		.find( ( token ) => token.startsWith( 'is-style-' ) );
	const styleName = styleClass?.slice( 'is-style-'.length ) || 'minimal';

	return getTableStyleDefinition( styleName ).name;
}

export function replaceTableStyleClassName( className, styleName ) {
	const definition = getTableStyleDefinition( styleName );
	const classNames = String( className || '' )
		.split( /\s+/ )
		.filter( ( token ) => token && ! token.startsWith( 'is-style-' ) );

	if ( definition.name !== 'minimal' ) {
		classNames.push( 'is-style-' + definition.name );
	}

	return classNames.join( ' ' );
}
