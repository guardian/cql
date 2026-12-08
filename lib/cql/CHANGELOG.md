# @guardian/cql

## 2.0.0

### Major Changes

- e323ec9: Nest theme properties to match UI, and add enough to enable light mode.

  Previously, theme properties were sometimes nested, and sometimes flattened into the root theme. Now, they're nested as the UI is nested, so chipWrapper contains the overrides for chipHandle and chipContent.

  It should be straightforward to port existing styling — just map your existing overrides to the new structure.

## 1.8.8

### Patch Changes

- 627a320: Fix `queryChange`'s serialised `queryStr` dropping quotes from a plain phrase containing a reserved character (`:`, `(`, `)`, or `"`) with no whitespace, e.g. `"hello:world"`. Previously only whitespace triggered re-quoting for plain phrases, while chip keys/values already correctly checked reserved characters too — the two now use the same predicate (`shouldQuoteStringValue`). Without this fix, a quoted phrase containing a colon is silently corrupted into an unquoted string, which then gets mis-parsed as a `key:value` chip the next time it's read.
- 3161499: Do not wrap text in chip or query inputs

## 1.8.7

### Patch Changes

- 670fed9: Do not reset selection state on blur, fixing https://github.com/guardian/cql/issues/122
- 670fed9: Add CustomElementConstructor return type to createCqlInput, fixing https://github.com/guardian/cql/issues/119
- 670fed9: Make description optional, https://github.com/guardian/cql/issues/120
- 49dc556: Inspect pasted HTML in an inert template to prevent resource loading and custom element activation during clipboard detection.

## 1.8.6

### Patch Changes

- 4bcde93: Allow clicks below CQL dropdown
- 36b43cd: Detect polarity changes in programmatic value updates

## 1.8.5

### Patch Changes

- d7ab4f7: Allow +/- to initiate chips on mobile
- 3d949f6: Do not add or remove chips when modifier keys are pressed alongside + or -
- 8e28872: Fix dropdown keyboard traversal when item on hover
- c318b75: Remove magic number causing succeeding text to be removedwhen chips are deleted with a click

## 1.8.4

### Patch Changes

- 955aead: Ensure that the chip separator is removed if the chip key is marked as editable again

## 1.8.3

### Patch Changes

- 253c6af: Don't create new chips for +/- if there's a non-whitespace character before them. Don't create a new chip for - if there's a non-whitespace character _after_ it, either.

## 1.8.2

### Patch Changes

- b8d83a6: Remove happydom to dev dependencies, and bump version, to remove critical vulnerability https://github.com/guardian/cql/security/dependabot/35

## 1.8.1

### Patch Changes

- a27b80f: Determine that the popover menu as unnavigable when it is displayed but does not contain any suggestions

  Preventing the UI from throwing an error on when there are no results for a chip value

- a27b80f: Use `from` to determine insertion node, fixing a bug when inserting small keys

## 1.8.0

### Minor Changes

- 2b0702c: Add negations to grammar, permitting users to add negations inline by removing the wrapping chip when they are in chip key position and no typeahead suggestion is present on Enter: e.g. `-nosuggestion{Enter}` will produce the query `-nosuggestion`, not `nosuggestion:`

## 1.7.1

### Patch Changes

- 8fe9429: Do not insert space after a plus if we are not in queryStr position

## 1.7.0

### Minor Changes

- 68a6c1b: Skip to value position when a colon is added to the end of a chipKey
- eaada6f: Add escaping for query strings, chip keys, and chip values

## 1.6.1

### Patch Changes

- 6a1ff48: Fix sort order of suggestions in Firefox

## 1.6.0

### Minor Changes

- 1b66d8b: Remove delete intent behaviour, as it seems unnecessary in an input where copy & paste is available

### Patch Changes

- 102ebe3: Prioritise typeahead keys when they start with the search string
- a750fbf: Use overflow: auto to avoid scrollbars when content does not overflow

## 1.5.0

### Minor Changes

- 4ddc14c: Enable placeholder themeing

## 1.4.0

### Minor Changes

- c6005f2: Permit quoted keys

### Patch Changes

- ebdce75: Improve mappings for query fields to avoid incorrectly displaying typeahead between adjacent fields
- 3b4707d: Correct mappings for quoted values

## 1.3.5

### Patch Changes

- 0be2010: Serialise chip values as plain text when they're all that's selected, to avoid surrounding their content into quotes
- 8d00ca5: Handle strings pasted into chip values as text, to permit them to include reserved characters

## 1.3.4

### Patch Changes

- 4156c05: Only focus the whole document when double-clicking on the outer editor
- 60b7f00: Pasting is better behaved when plain text queries are pasted

## 1.3.3

### Patch Changes

- 5325e02: Account for whitespace at the start of the document when it begins with a chip
- fc1f615: Proper minus for chip polarity minus

## 1.3.2

### Patch Changes

- d0a4e3e: Do not attempt to parse HTML on paste if the HTML is not a cql doc

## 1.3.1

### Patch Changes

- d9ebea2: Double clicking on the input selects everything; blurring the input removes the selection correctly, deselected selected chips

## 1.3.0

### Minor Changes

- fe653b6: Parse shortcuts from query strings, and add chips when shortcuts are pressed in the UI

## 1.2.0

### Minor Changes

- 84b424f: Adjust keymapping to account for cross-platform behaviour

## 1.1.0

### Minor Changes

- 0322be7: Permit all unreserved characters in chip keys

## 1.0.0

### Major Changes

- 20227b8: Make field prefix generally optional, normalising output to remove it by default.

  This ensures instantiating chips with `+` is still possible, while keeping the syntax of the output cleaner.

  This is a breaking change, as it changes the output of query string.

### Patch Changes

- b533b58: Correct mappings to ensure that suggestions are correctly applied when chip values are quoted
- eb1651f: Preserve selection on paste

## 0.1.10

### Patch Changes

- f8db4a8: Remove speculative tab handler, as it's trapping focus

## 0.1.9

### Patch Changes

- 20f9525: Skip to end of line on init to match focus behaviour elsewhere
  Call ProseMirror's focus method to fix an issue with focus not applying in consuming apps
  Add autofocus support

## 0.1.8

### Patch Changes

- 7448926: Shocking U-turn: propagate all events, delegate to the consumer :D

## 0.1.7

### Patch Changes

- 2015347: Cmd-Shift-Z for redo

## 0.1.6

### Patch Changes

- 5934944: Hide horizontal scrollbar to match browser input scroll behaviour
- cdbd00b: Additional styling options for ease of integration w/ Grid
- cdbd00b: When updating the query from the input value, move the selection within the chip value if it is on the edge of the doc diff, and there's a chip behind where it would be

## 0.1.5

### Patch Changes

- d7772df: Alter selection index on hover
- f7be8aa: Make the typeahead suggestion label optional
  Makes typehead searches case insensitive, where the search is through a static list of values

## 0.1.4

### Patch Changes

- e1ffb73: More changes after testing in Grid:

  - Refactor placeholder to avoid decorations, to fix bug in Firefox where ephemerally selecting placeholder text was possible
  - Handle overflowing input more gracefully within chip keys and values
  - Remove chip if backspace or delete is pressed within a chip value
  - Diff state on input to preserve user selection when nput `value` changes in some cases

## 0.1.3

### Patch Changes

- 5a7c926: Do not block updates on the state of the current query AST

## 0.1.2

### Patch Changes

- 614055d: Changes in response to @paperboyo's feedback:
  - Add separator on initial render of chip key if readonly
  - Hitting backspace or delete within a chip removes the chip
  - Ensure caret behaves itself when navigating out of empty chips
  - Ensure chip values are readonly until a chip key is set, and remove the colon separator until a chip key is set
  - Do not permit selections within readonly chipkeys
  - popover=manual for typeahead, to ensure that the popover is not dismissed when
    the user clicks into a suggestion position
  - Fix scrollbar in popover
  - Cmd-A within a value selects the value first, then the entire query
  - Show the popover if it has been dismissed and we receive ArrowUp|ArrowDown
  - Ctrl-Arrow(Left|Right) moves to start/end of line
  - Do not leak events to the wider DOM
  - Add placeholder

## 0.1.1

### Patch Changes

- 886f2f9: Many small changes to prepare for use in Grid

## 0.1.3

### Patch Changes

- 93e9521: Initial release

## 0.1.2

### Patch Changes

- 7f1cfe3: Initial release

## 0.1.1

### Patch Changes

- 50dfa89: Initial release
