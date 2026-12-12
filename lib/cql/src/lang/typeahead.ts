import { CqlQuery, CqlField } from "./ast";
import { Token } from "./token";
import {
  DateSuggestionOption,
  TextSuggestionOption,
  TypeaheadSuggestion,
  SuggestionType,
} from "./types";
import { getCqlFieldsFromCqlBinary } from "./utils";

type TypeaheadResolver =
  | ((str: string, signal?: AbortSignal) => Promise<TextSuggestionOption[]>)
  | TextSuggestionOption[];

const compareValueAndLabel =
  (compare: string, f: (optionStr: string, compareStr: string) => boolean) =>
  (option: TextSuggestionOption) =>
    f(option.value.toLowerCase(), compare) ||
    f(option.label?.toLowerCase() || "", compare);

const filterAndSortTextSuggestionOption = (
  suggestions: TextSuggestionOption[],
  str: string,
) => {
  const lowerCaseStr = str.toLowerCase();
  return suggestions
    .filter(
      compareValueAndLabel(lowerCaseStr, (str, compare) =>
        str.includes(compare),
      ),
    )
    .sort((a, b) => {
      const aStartsWith = compareValueAndLabel(lowerCaseStr, (str, compare) =>
        str.startsWith(compare),
      )(a);
      const bStartsWith = compareValueAndLabel(lowerCaseStr, (str, compare) =>
        str.startsWith(compare),
      )(b);
      if (aStartsWith === bStartsWith) {
        return 0;
      } else {
        return aStartsWith ? -1 : 1;
      }
    });
};

export type TypeaheadFieldOptions = {
  id: string;
  name: string;
  keyDescription?: string;
  valueDescription?: string;
  resolver?: TypeaheadResolver;
  suggestionType?: SuggestionType;
};

export class TypeaheadField {
  public id: string;
  public name: string;
  public keyDescription?: string;
  public valueDescription?: string;
  public suggestionType: SuggestionType;
  private resolver?: TypeaheadResolver;

  constructor({
    id,
    name,
    keyDescription,
    valueDescription,
    resolver,
    suggestionType = "TEXT",
  }: TypeaheadFieldOptions) {
    this.id = id;
    this.name = name;
    this.keyDescription = keyDescription;
    this.valueDescription = valueDescription;
    this.resolver = resolver;
    this.suggestionType = suggestionType;
  }

  public resolveSuggestions(
    str: string,
    signal?: AbortSignal,
  ): Promise<TextSuggestionOption[]> | undefined {
    if (Array.isArray(this.resolver)) {
      return Promise.resolve(
        filterAndSortTextSuggestionOption(this.resolver, str),
      );
    }

    return this.resolver?.(str, signal);
  }

  public toSuggestionOption(): TextSuggestionOption {
    return new TextSuggestionOption(this.name, this.id, this.keyDescription);
  }
}

export class Typeahead {
  private typeaheadFieldEntries: TextSuggestionOption[];
  private abortController: AbortController | undefined;

  constructor(private typeaheadFields: TypeaheadField[]) {
    this.typeaheadFieldEntries = this.typeaheadFields.map((field) =>
      field.toSuggestionOption(),
    );
  }

  public getSuggestions(
    program: CqlQuery,
    signal?: AbortSignal,
  ): Promise<TypeaheadSuggestion[]> {
    return new Promise((resolve, reject) => {
      // Abort existing fetch, if it exists
      this.abortController?.abort();

      if (!program.content) {
        return resolve([]);
      }

      const abortController = new AbortController();
      this.abortController = abortController;
      abortController.signal.addEventListener("abort", () => {
        reject(new DOMException("Aborted", "AbortError"));
      });

      const eventuallySuggestions = getCqlFieldsFromCqlBinary(
        program.content,
      ).flatMap((queryField) => this.suggestCqlField(queryField, signal));

      return Promise.all(eventuallySuggestions)
        .then((suggestions) => resolve(suggestions.flat()))
        .catch(reject);
    });
  }

  private getSuggestionsForKeyToken(keyToken: Token): TypeaheadSuggestion[] {
    const suggestions = this.suggestFieldKey(keyToken.literal ?? "");

    if (!suggestions) {
      return [];
    }

    return [
      {
        from: keyToken.start,
        to: Math.max(keyToken.start, keyToken.end - 1), // Do not include ':'
        position: "chipKey",
        suggestions,
        type: "TEXT",
        suffix: ":",
      },
    ];
  }

  private async suggestCqlField(
    q: CqlField,
    signal?: AbortSignal,
  ): Promise<TypeaheadSuggestion[]> {
    const { key, value } = q;
    const keySuggestions = this.getSuggestionsForKeyToken(key);

    const maybeValueSuggestions = this.suggestFieldValue(
      key.literal ?? "",
      value?.literal ?? "",
      signal,
    );

    if (!maybeValueSuggestions) {
      return Promise.resolve(keySuggestions);
    }

    return maybeValueSuggestions.suggestions.then((suggestions) => [
      ...keySuggestions,
      {
        from: value ? value.start - 1 : key.end, // Extend backwards into chipKey's ':'
        to: value ? value.end : key.end,
        position: "chipValue",
        suggestions,
        type: maybeValueSuggestions.type,
        description: maybeValueSuggestions.description,
        suffix: " ",
      } as TypeaheadSuggestion,
    ]);
  }

  private suggestFieldKey(str: string): TextSuggestionOption[] | undefined {
    if (str === "") {
      return this.typeaheadFieldEntries;
    }

    const suggestions = filterAndSortTextSuggestionOption(
      this.typeaheadFieldEntries,
      str,
    );

    if (suggestions.length) {
      return suggestions;
    } else {
      return undefined;
    }
  }

  private suggestFieldValue(
    key: string,
    str: string,
    signal?: AbortSignal,
  ):
    | {
        type: "TEXT";
        description?: string;
        suggestions: Promise<TextSuggestionOption[]>;
      }
    | {
        type: "DATE";
        description?: string;
        suggestions: Promise<DateSuggestionOption[]>;
      }
    | undefined {
    const resolver = this.typeaheadFields.find((_) => _.id == key);

    if (!resolver) {
      return undefined;
    }

    if (resolver.suggestionType === "DATE") {
      return {
        type: "DATE",
        suggestions: Promise.resolve([
          new DateSuggestionOption("1 day ago", "-1d"),
          new DateSuggestionOption("7 days ago", "-7d"),
          new DateSuggestionOption("14 days ago", "-14d"),
          new DateSuggestionOption("30 days ago", "-30d"),
          new DateSuggestionOption("1 year ago", "-1y"),
        ]),
      };
    }

    const suggestions = resolver.resolveSuggestions(str, signal);
    if (suggestions) {
      return {
        type: "TEXT",
        description: resolver.valueDescription,
        suggestions,
      };
    }
  }
}
