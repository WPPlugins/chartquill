import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(
	dirname( fileURLToPath( import.meta.url ) ),
	'..'
);
const commonEntrypoints = [
	'blocks/chart/index=src/blocks/chart/index.js',
	'blocks/chart/view=src/blocks/chart/view.js',
	'blocks/data-table/index=src/blocks/data-table/index.js',
];
const premiumEntrypoints = [
	'premium/extend-chart=src/premium/extend-chart.js',
	'premium/view=src/premium/view.js',
];

export function getBuildArguments( command, { hasPremiumSource } = {} ) {
	if ( command !== 'build' && command !== 'start' ) {
		throw new Error( 'ChartQuill build command must be build or start.' );
	}

	const includePremium =
		typeof hasPremiumSource === 'boolean'
			? hasPremiumSource
			: existsSync(
					join( projectRoot, 'src', 'premium', 'extend-chart.js' )
			  );

	return [
		command,
		...commonEntrypoints,
		...( includePremium ? premiumEntrypoints : [] ),
		'--blocks-manifest',
	];
}

function run() {
	const command = process.argv[ 2 ];
	const require = createRequire( import.meta.url );
	const wpScripts = require.resolve( '@wordpress/scripts/bin/wp-scripts.js' );
	const child = spawn(
		process.execPath,
		[ wpScripts, ...getBuildArguments( command ) ],
		{
			cwd: projectRoot,
			stdio: 'inherit',
			windowsHide: true,
		}
	);

	child.once( 'error', ( error ) => {
		throw error;
	} );
	child.once( 'exit', ( code, signal ) => {
		if ( signal ) {
			process.kill( process.pid, signal );
			return;
		}
		process.exitCode = code ?? 1;
	} );
}

if (
	process.argv[ 1 ] &&
	resolve( process.argv[ 1 ] ) === fileURLToPath( import.meta.url )
) {
	run();
}
