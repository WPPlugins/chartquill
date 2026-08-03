function asText( value ) {
	return String( value ?? '' );
}

function asSignature( value ) {
	return String( value ?? '' );
}

/**
 * Create the local editor state for a committed data source.
 *
 * @param {string} committedText   Current serialized chart data.
 * @param {string} sourceSignature Signature of the current saved data.
 * @return {Object} Draft state.
 */
export function createDataDraftState( committedText, sourceSignature ) {
	const text = asText( committedText );

	return {
		text,
		committedText: text,
		sourceSignature: asSignature( sourceSignature ),
		dirty: false,
		hasExternalChange: false,
	};
}

/**
 * Update the local textarea without changing the committed source.
 *
 * Returning to the latest committed text resolves a pending external-change
 * warning without losing either version implicitly.
 *
 * @param {Object} state Draft state.
 * @param {string} text  Next textarea value.
 * @return {Object} Updated draft state.
 */
export function editDataDraft( state, text ) {
	const nextText = asText( text );
	const dirty = nextText !== state.committedText;

	return {
		...state,
		text: nextText,
		dirty,
		hasExternalChange: dirty ? state.hasExternalChange : false,
	};
}

/**
 * Synchronize a new saved data source into the editor.
 *
 * Clean drafts follow the saved source. Dirty drafts are retained and marked
 * as conflicted, while the latest source is kept as the discard target.
 *
 * @param {Object} state           Draft state.
 * @param {string} committedText   Latest serialized chart data.
 * @param {string} sourceSignature Signature of the latest saved data.
 * @return {Object} Synchronized draft state.
 */
export function syncDataDraft( state, committedText, sourceSignature ) {
	const nextSignature = asSignature( sourceSignature );

	if ( nextSignature === state.sourceSignature ) {
		return state;
	}

	const nextCommittedText = asText( committedText );

	if ( ! state.dirty ) {
		return createDataDraftState( nextCommittedText, nextSignature );
	}

	return {
		...state,
		committedText: nextCommittedText,
		sourceSignature: nextSignature,
		hasExternalChange: true,
	};
}

/**
 * Discard the local draft and load the latest committed source.
 *
 * @param {Object} state Draft state.
 * @return {Object} Clean draft state.
 */
export function discardDataDraft( state ) {
	return createDataDraftState( state.committedText, state.sourceSignature );
}

/**
 * Mark a successfully applied document as the new committed source.
 *
 * @param {string} committedText   Canonical serialized chart data.
 * @param {string} sourceSignature Signature of the committed data.
 * @return {Object} Clean draft state.
 */
export function commitDataDraft( committedText, sourceSignature ) {
	return createDataDraftState( committedText, sourceSignature );
}
