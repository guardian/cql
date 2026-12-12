import { TypeaheadField } from "../typeahead";
import { TextSuggestionOption } from "../types";

export const testTags = [
  new TextSuggestionOption("Tags are magic", "tags-are-magic", "A magic tag"),
  new TextSuggestionOption(
    "Tag with a space in it",
    "Tag with space",
    "A tag with whitespace in the id. Gosh",
  ),
  new TextSuggestionOption(
    "abc DEF",
    "GHI jkl",
    "A tag with a mix of upper and lowercase strings",
  ),
];

export class TestTypeaheadHelpers {
  public typeaheadFields = [
    new TypeaheadField({
      id: "tag",
      name: "Tag",
      keyDescription: "Search by content tags, e.g. sport/football",
      resolver: this.getAsyncTags,
    }),
    new TypeaheadField({
      id: "sync",
      name: "Sync",
      keyDescription: "Search synchronous list of tags",
      resolver: testTags,
    }),
    new TypeaheadField({
      id: "section",
      name: "Section",
      keyDescription: "Search by content sections, e.g. section/news",
      resolver: this.getSections,
    }),
    new TypeaheadField({
      id: "from-date",
      name: "From date",
      keyDescription: "The date to search from",
      suggestionType: "DATE",
    }),
    new TypeaheadField({
      id: "id",
      name: "ID",
      keyDescription: "The content ID",
    }),
  ];

  private getAsyncTags(): Promise<TextSuggestionOption[]> {
    return Promise.resolve(testTags);
  }

  private getSections(): Promise<TextSuggestionOption[]> {
    return Promise.resolve([
      new TextSuggestionOption(
        "Also sections",
        "sections-are-magic",
        "Sections are less magic",
      ),
    ]);
  }
}
