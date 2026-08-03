import { barRecipe } from './recipes/bar';
import { heatmapRecipe } from './recipes/heatmap';
import { histogramRecipe } from './recipes/histogram';
import { lineRecipe } from './recipes/line';
import { pieRecipe } from './recipes/pie';
import { scatterRecipe } from './recipes/scatter';

const recipeFamilies = new Map();

export function registerChartRecipe( recipe ) {
	if (
		! recipe ||
		typeof recipe.id !== 'string' ||
		! recipe.id ||
		! Number.isInteger( recipe.version ) ||
		recipe.version < 1 ||
		typeof recipe.compile !== 'function'
	) {
		throw new TypeError(
			'A chart recipe needs an ID, positive integer version, and compiler.'
		);
	}

	const family = recipeFamilies.get( recipe.id ) || new Map();

	if ( family.has( recipe.version ) ) {
		throw new TypeError(
			`Chart recipe ${ recipe.id } v${ recipe.version } is already registered.`
		);
	}

	family.set( recipe.version, Object.freeze( { ...recipe } ) );
	recipeFamilies.set( recipe.id, family );
}

export function getChartRecipe( id, version ) {
	const family = recipeFamilies.get( id );

	if ( ! family ) {
		return null;
	}

	if ( Number.isInteger( version ) ) {
		return family.get( version ) || null;
	}

	const versions = Array.from( family.keys() );
	const latestVersion = Math.max( ...versions );

	return family.get( latestVersion ) || null;
}

export function getChartRecipes() {
	return Array.from( recipeFamilies.values() ).flatMap( ( family ) =>
		Array.from( family.values() )
	);
}

export function hasChartRecipe( id, version ) {
	if ( Number.isInteger( version ) ) {
		return recipeFamilies.get( id )?.has( version ) || false;
	}

	return recipeFamilies.has( id );
}

export function isChartRecipeAvailable( recipe ) {
	const registered = getChartRecipe( recipe?.id, recipe?.version );

	return Boolean(
		registered &&
			( typeof registered.supports !== 'function' ||
				registered.supports( recipe ) )
	);
}

registerChartRecipe( barRecipe );
registerChartRecipe( heatmapRecipe );
registerChartRecipe( histogramRecipe );
registerChartRecipe( lineRecipe );
registerChartRecipe( scatterRecipe );
registerChartRecipe( pieRecipe );
