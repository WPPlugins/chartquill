const REGISTRY_SYMBOL = Symbol.for( 'chartquill.recipe-mode-extensions.v1' );

function createRegistryState() {
	return {
		extensions: new Map(),
		listeners: new Set(),
		version: 0,
	};
}

function getRegistryState() {
	if ( ! globalThis[ REGISTRY_SYMBOL ] ) {
		globalThis[ REGISTRY_SYMBOL ] = createRegistryState();
	}

	return globalThis[ REGISTRY_SYMBOL ];
}

function assertNonEmptyString( value, name ) {
	if ( typeof value !== 'string' || value.trim() === '' ) {
		throw new TypeError( `${ name } must be a non-empty string.` );
	}
}

function assertRecipeVersion( recipeVersion ) {
	if ( ! Number.isInteger( recipeVersion ) || recipeVersion < 1 ) {
		throw new TypeError( 'recipeVersion must be a positive integer.' );
	}
}

function assertExtensionKey( recipeId, recipeVersion, mode ) {
	assertNonEmptyString( recipeId, 'recipeId' );
	assertRecipeVersion( recipeVersion );
	assertNonEmptyString( mode, 'mode' );
}

function createExtensionKey( recipeId, recipeVersion, mode ) {
	return JSON.stringify( [ recipeId, recipeVersion, mode ] );
}

function metadataIsEqual( first, second ) {
	if ( first === second ) {
		return true;
	}

	if ( ! first || ! second ) {
		return false;
	}

	const firstEntries = Object.entries( first );
	const secondEntries = Object.entries( second );

	return (
		firstEntries.length === secondEntries.length &&
		firstEntries.every( ( [ key, value ] ) =>
			Object.is( value, second[ key ] )
		)
	);
}

function extensionsAreEqual( first, second ) {
	return Boolean(
		first &&
			first.compile === second.compile &&
			first.validate === second.validate &&
			metadataIsEqual( first.metadata, second.metadata )
	);
}

function notifySubscribers( state ) {
	state.version += 1;

	for ( const listener of Array.from( state.listeners ) ) {
		listener( state.version );
	}
}

/**
 * Registers a compiler for a recipe mode that can live in another bundle.
 *
 * The newest registration owns the key. Its unregister callback only removes
 * that exact registration, so cleanup from a replaced bundle is harmless.
 *
 * @param {Object}   extension                   Extension definition.
 * @param {string}   extension.recipeId          Recipe family identifier.
 * @param {number}   [extension.recipeVersion=1] Recipe version.
 * @param {string}   extension.mode              Recipe mode identifier.
 * @param {Function} extension.compile           Mode compiler.
 * @param {Function} [extension.validate]        Optional validator.
 * @param {Object}   [extension.metadata]        Optional public metadata.
 * @return {Function} Idempotent unregister callback.
 */
export function registerRecipeModeExtension( {
	recipeId,
	recipeVersion = 1,
	mode,
	compile,
	validate,
	metadata,
} = {} ) {
	assertExtensionKey( recipeId, recipeVersion, mode );

	if ( typeof compile !== 'function' ) {
		throw new TypeError( 'compile must be a function.' );
	}

	if ( validate !== undefined && typeof validate !== 'function' ) {
		throw new TypeError( 'validate must be a function when provided.' );
	}

	if (
		metadata !== undefined &&
		( metadata === null ||
			typeof metadata !== 'object' ||
			Array.isArray( metadata ) )
	) {
		throw new TypeError( 'metadata must be an object when provided.' );
	}

	const state = getRegistryState();
	const key = createExtensionKey( recipeId, recipeVersion, mode );
	const previousEntry = state.extensions.get( key );
	const candidate = Object.freeze( {
		recipeId,
		recipeVersion,
		mode,
		compile,
		...( validate ? { validate } : {} ),
		...( metadata ? { metadata: Object.freeze( { ...metadata } ) } : {} ),
	} );
	const extension = extensionsAreEqual( previousEntry?.extension, candidate )
		? previousEntry.extension
		: candidate;
	const registration = Symbol( key );

	state.extensions.set( key, { extension, registration } );

	if ( extension !== previousEntry?.extension ) {
		notifySubscribers( state );
	}

	let isRegistered = true;

	return () => {
		if ( ! isRegistered ) {
			return;
		}

		isRegistered = false;

		if ( state.extensions.get( key )?.registration !== registration ) {
			return;
		}

		state.extensions.delete( key );
		notifySubscribers( state );
	};
}

export function getRecipeModeExtension( recipeId, recipeVersion, mode ) {
	assertExtensionKey( recipeId, recipeVersion, mode );

	return (
		getRegistryState().extensions.get(
			createExtensionKey( recipeId, recipeVersion, mode )
		)?.extension || null
	);
}

export function hasRecipeModeExtension( recipeId, recipeVersion, mode ) {
	return Boolean( getRecipeModeExtension( recipeId, recipeVersion, mode ) );
}

export function subscribeRecipeModeExtensions( listener ) {
	if ( typeof listener !== 'function' ) {
		throw new TypeError( 'listener must be a function.' );
	}

	const state = getRegistryState();
	state.listeners.add( listener );

	let isSubscribed = true;

	return () => {
		if ( ! isSubscribed ) {
			return;
		}

		isSubscribed = false;
		state.listeners.delete( listener );
	};
}

export function getRecipeModeExtensionVersion() {
	return getRegistryState().version;
}
