import { EditorView } from "prosemirror-view";
import { createParser } from "../lang/Cql";
import { cqlQueryStrFromQueryAst } from "../lang/interpreter";
import { ScannerSettings } from "../lang/scanner";
import { Typeahead } from "../lang/typeahead";
import { CqlQuery } from "../lib";
import { DebugChangeEventDetail, QueryChangeEventDetail } from "../types/dom";
import { DeepPartial } from "../types/utils";
import { createEditorView } from "./editor/editor";
import {
  CLASS_CHIP_KEY_READONLY,
  CLASS_CHIP_SELECTED,
  CLASS_VISIBLE,
  createCqlPlugin,
} from "./editor/plugins/cql";
import { CLASSNAME_PLACEHOLDER } from "./editor/plugins/placeholder";
import {
  CLASS_NO_RESULTS,
  CLASS_PENDING,
  RenderPopoverContent,
} from "./popover/TypeaheadPopover";
import { applyPartialTheme, CqlTheme } from "./theme";

export const typeaheadTestId = "cql-input-typeahead";
export const errorTestId = "cql-input-error";
export const errorMsgTestId = "cql-input-error-message";

export type CqlConfig = {
  syntaxHighlighting?: boolean;
  renderPopoverContent?: RenderPopoverContent;
  theme?: DeepPartial<CqlTheme>;
  lang?: Partial<ScannerSettings>;
  enableDebugEvents?: boolean;
  displaySearchIcon?: boolean;
};

const searchIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" class="Cql__SearchIcon" viewBox="0 0 24 24"><path d="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z" /></svg>`;

export const createCqlInput = (
  typeahead: Typeahead,
  config: CqlConfig = {
    syntaxHighlighting: true,
  },
): CustomElementConstructor => {
  class CqlInput extends HTMLElement {
    static observedAttributes = ["value", "placeholder"];

    public editorView: EditorView | undefined;
    public value = "";
    public updateEditorView: ((str: string) => void) | undefined = undefined;
    public parseCqlStr: ReturnType<typeof createParser> | undefined = undefined;
    public cqlInput: HTMLElement | undefined;

    connectedCallback() {
      const cqlInputId = "cql-input";
      const cqlTypeaheadId = "cql-typeahead";
      const cqlErrorId = "cql-error";
      const shadow = this.attachShadow({ mode: "open" });

      const initialValue = this.getAttribute("value") ?? "";
      const placeholder = this.getAttribute("placeholder") ?? undefined;
      const autofocus = this.getAttribute("autofocus");

      shadow.innerHTML = `
        <div id="${cqlInputId}" spellcheck="false">${config.displaySearchIcon ? searchIconSvg : ""}</div>
        <div id="${cqlTypeaheadId}" class="Cql__TypeaheadPopoverContainer" data-testid="${typeaheadTestId}" popover="manual"></div>
        <div id="${cqlErrorId}" class="Cql__ErrorPopover" data-testid="${errorTestId}" popover="manual"></div>
      `;

      const template = this.createTemplate(config.theme ?? {});
      shadow.appendChild(template.content.cloneNode(true));

      const cqlInput = shadow.getElementById(cqlInputId)!;
      this.cqlInput = cqlInput;
      const typeaheadEl = shadow.getElementById(cqlTypeaheadId)!;
      const errorEl = shadow.getElementById(cqlErrorId)!;

      const onChange = ({
        queryAst,
        error,
      }: {
        queryAst?: CqlQuery;
        error?: string;
      }) => {
        if (!queryAst) {
          return;
        }

        const queryStr = cqlQueryStrFromQueryAst(queryAst);
        this.value = queryStr;

        this.dispatchEvent(
          new CustomEvent<QueryChangeEventDetail>("queryChange", {
            detail: {
              queryAst,
              error,
              queryStr,
            },
          }),
        );
      };

      this.parseCqlStr = createParser(config.lang);

      const onDebug = config.enableDebugEvents
        ? (detail: DebugChangeEventDetail) => {
            this.dispatchEvent(
              new CustomEvent<DebugChangeEventDetail>("debugChange", {
                detail,
              }),
            );
          }
        : undefined;

      const plugin = createCqlPlugin({
        typeahead,
        typeaheadEl,
        errorEl,
        onChange,
        onDebug,
        config,
        parser: this.parseCqlStr,
      });

      const { editorView, updateEditorView } = createEditorView({
        initialValue,
        placeholder,
        mountEl: this.cqlInput,
        plugins: [plugin],
        parser: this.parseCqlStr,
      });

      editorView.dom.classList.add("Cql__ContentEditable");

      this.updateEditorView = updateEditorView;
      this.editorView = editorView;

      if (autofocus !== null && autofocus !== "false") {
        editorView.focus();
      }
    }

    public disconnectedCallback() {
      this.editorView?.destroy();
    }

    public attributeChangedCallback(
      name: string,
      _oldValue: string,
      newValue: string,
    ) {
      if (!this.parseCqlStr) {
        return;
      }

      switch (name) {
        case "value": {
          // We defend here against updating the view if the underlying query
          // has not changed, because updating the underlying query is likely to
          // disrupt the user selection. As an optimisation, we run a basic
          // equivalence check, before normalising the new value and comparing
          // it against the old one.
          const basicValueHasNotChanged = newValue === this.value;
          if (basicValueHasNotChanged) {
            return;
          }
          const currentResult = this.parseCqlStr(this.value);
          const newResult = this.parseCqlStr(newValue);

          // This is a little dangerous: we are assuming that the incoming query is well formed.
          if (!newResult.queryAst) {
            return;
          }

          const normalisedValueHasChanged =
            (currentResult.queryAst &&
              cqlQueryStrFromQueryAst(currentResult.queryAst)) !==
            cqlQueryStrFromQueryAst(newResult.queryAst);

          if (normalisedValueHasChanged) {
            this.updateEditorView?.(newValue);
          }
        }
      }
    }

    public focus() {
      this.editorView?.focus();
    }

    public createTemplate(partialTheme: DeepPartial<CqlTheme>) {
      const {
        color: baseColor,
        input: {
          layout: inputLayout,
          chipWrapper: { color: chipWrapperColor, chipContent, chipHandle },
          placeholder,
        },
        tokens,
        baseBorderRadius,
        baseFontSize,
        typeahead,
      } = applyPartialTheme(partialTheme);
      const template = document.createElement("template");
      const placeholderPadding = `calc(${inputLayout.padding} + ${chipContent.layout.padding})`;
      const inputPadding = config.displaySearchIcon
        ? `calc(${inputLayout.padding} + 30px)`
        : inputLayout.padding;

      template.innerHTML = `
        <style>
          * {
            box-sizing: border-box;
          }

          .Cql__ContentEditable {
            display: inline-flex;
            width: 100%;
            padding: ${inputLayout.padding} ${inputLayout.padding} ${inputLayout.padding} ${inputPadding};
            border-radius: ${baseBorderRadius};
            align-items: center;
            white-space: pre-wrap;
            overflow-x: auto;
            /* Hide scrollbars to emulate input scroll */
            -ms-overflow-style: none;  /* Internet Explorer 10+ */
            scrollbar-width: none;  /* Firefox, Safari 18.2+, Chromium 121+ */
            color: ${baseColor.text};
          }

          ${
            config.displaySearchIcon
              ? `.Cql__SearchIcon {
            position: absolute;
            height: 100%;
            padding: 7px 7px 7px 8px;
            fill: ${baseColor.text};
            opacity: 0.8;
          }`
              : ""
          }

          .${CLASSNAME_PLACEHOLDER} {
            display: inline-block;
            position: absolute;
            width: 100%;
            left: 0;
            top: 0;
            padding: ${placeholderPadding} ${placeholderPadding} ${placeholderPadding} ${config.displaySearchIcon ? `calc(${inputPadding} + ${placeholderPadding} - 5px)` : placeholderPadding};
            white-space: nowrap;
            overflow-x: hidden;
            text-overflow: ellipsis;
            vertical-align: bottom;
            pointer-events: none;
            cursor: text;
            color: ${placeholder.color.text};
          }

          .container::-webkit-scrollbar {
            /* Hide scrollbars to emulate input scroll */
            display: none;  /* Older Safari and Chromium */
          }

          query-str {
            /* We apply wrapper padding here to ensure that when there is no chip, the input does not shrink */
            padding: ${chipContent.layout.padding};
            /* Ensure there's always space for input */
            min-width: 5px;
            flex-shrink: 0;
          }

          chip-wrapper {
            display: inline-flex;
            flex-shrink: 0;
            background-color: ${chipWrapperColor.background};
            margin: 0 5px;
            border-radius: ${baseBorderRadius};
          }

          chip-key {
            /* This is to ensure the separator between key and value (':') remains aligned with the chip content */
            display: inline;
            padding: 0 5px;
          }

          chip-value {
            flex-shrink: 0;
          }

          chip-value[contenteditable="true"] {
            padding-right: 5px;
          }

          query-str, chip-key, chip-value {
            white-space: nowrap;
          }

          ${Object.entries(tokens.color)
            .map(([token, color]) => `.CqlToken__${token} { color: ${color}; }`)
            .join("\n")}

          #cql-input {
            display: block;
            position: relative;
            font-size: ${baseFontSize};
            line-height: initial;
          }

          .Cql__PopoverTabs {
            display: flex;
            flex-direction: column;
          }

          .Cql__PopoverTabHeader {
            display: flex;
            flex-grow: 0;
          }

          .Cql__PopoverTabItem {
            color: #bbb;
            cursor: pointer;
            flex-grow: 1;
            text-align: center;
            border-bottom: 1px solid #495e65;
          }

          .Cql__PopoverTabContentContainer {
            overflow-y: auto;
          }

          .Cql__PopoverTabItem:hover,
          .Cql__PopoverTabItem--active {
            background-color: rgba(255,255,255,0.1);
            color: #eee;
            border-bottom: 1px solid lightblue;
          }

          .Cql__Input {
            height: 1.5em;
            font-size: 1em;
          }

          .Cql__Option {
            padding: ${typeahead.option.layout.padding};
            transition: color 0.1s background 0.1s;
          }

          .Cql__OptionLabel {
            display: flex;
            justify-content: space-between;
          }

          .Cql__OptionValue {
            font-size: 0.7em;
          }

          .Cql__Option--is-selected {
            background-color: ${typeahead.selectedOption.color.background};
            color: ${typeahead.selectedOption.color.text};
          }

          .Cql__Option--is-disabled {
            color: #bbb;
            pointer-events: none;
            cursor: not-allowed;
          }

          .Cql__Option:hover {
            cursor: pointer;
          }

          .Cql__OptionDescription {
            font-size: calc(${baseFontSize} * 0.8);
          }

          .Cql__ChipKey--readonly {
            color: ${chipContent.color.readonly};
          }

          .Cql__ChipWrapperContent {
            display: inline-flex;
            padding: ${chipContent.layout.padding};
          }

          .Cql__ChipWrapper--is-pending-delete {
            box-shadow: 0 0 0 1px #c52b2b;
            overflow: hidden;
          }

          .ProseMirror-focused .${CLASS_CHIP_SELECTED} {
            background-color: #334fa3;
          }

          .Cql__ChipWrapperDeleteHandle, .Cql__ChipWrapperPolarityHandle {
            display: inline-flex;
            align-items: center;
            background-color: ${chipHandle.color.background};
            padding: 0 5px;
            cursor: pointer;
          }

          .Cql__ChipWrapperDeleteHandle {
            border-radius: 0 ${baseBorderRadius} ${baseBorderRadius} 0;
            ${chipHandle.color.border ? `border-left: 1px solid ${chipHandle.color.border}` : ""} ;
          }

          .Cql__ChipWrapperPolarityHandle {
            border-radius: ${baseBorderRadius} 0 0 ${baseBorderRadius};
            ${chipHandle.color.border ? `border-right: 1px solid ${chipHandle.color.border}` : ""} ;
          }

          .Cql__TypeaheadDateInput {
            width: 100%;
            border-radius: ${baseBorderRadius};
            border: none;
          }

          .Cql__Button {
            background-color: transparent;
            border: 1px solid #aaa;
            color: ${baseColor.text};
            border-radius: 3px;
            font-size: 1em;
            padding: 2px 9px;
          }

          .Cql__AbsoluteDateOption {
            display: flex;
            gap: 5px;
          }

          .Cql__TypeaheadPopoverContainer, .Cql__ErrorPopover {
            color: ${baseColor.text};
            position: absolute;
            min-width: ${typeahead.layout.minWidth};
            margin: 0;
            padding: 0;
            background: none;
            border: none;
          }

          .Cql__TypeaheadPopover {
            display: flex;
            width: 100%;
            height: 100%;
            max-height: min(80vh, 400px);
            padding: ${typeahead.layout.padding};
            font-size: ${baseFontSize};
            border-radius: ${typeahead.layout.borderRadius};
            background-color: ${typeahead.color.background};
            border: 1px solid grey;
            overflow: hidden;
          }

          .Cql__TextSuggestionContainer {
            width: 100%;
            overflow-y: auto;
          }

          .Cql__ErrorPopover {
            display: none;
            width: max-content;
            background: transparent;
            border: none;
            color: red;
          }

          .Cql__ErrorPopover:after {
            content: '~'
          }

          .Cql__ErrorMessageContainer {
            display: none;
          }

          @keyframes placeHolderShimmer {
            0%{
                background-position: -468px 0
            }
            100%{
                background-position: 468px 0
            }
          }

          .${CLASS_CHIP_KEY_READONLY} {
            pointer-events: none;
          }

          .${CLASS_PENDING} {
            position: relative;
            color: #bbb;
            animation-duration: 1.25s;
            animation-fill-mode: forwards;
            animation-iteration-count: infinite;
            animation-name: placeHolderShimmer;
            animation-timing-function: linear;
            background: darkgray;
            background: linear-gradient(to right, rgba(255,255,255,0.1) 10%, rgba(255,255,255,0.2) 18%, rgba(255,255,255,0.1) 33%);
            background-size: 200% 2em;
          }

          .${CLASS_NO_RESULTS} {
            opacity: 0.5;
          }

          .${CLASS_VISIBLE} {
            display: block;
          }
        </style>
      `;

      return template;
    }
  }

  return CqlInput;
};
