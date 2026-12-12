import { DeepPartial } from "../types/utils";
import { mergeDeep } from "../utils/merge";

export type CqlTheme = {
  baseFontSize: string;
  baseBorderRadius: string;
  color: {
    text: string;
  };
  input: {
    layout: {
      padding: string;
    };
    chipWrapper: {
      color: {
        background: string;
      };
      chipContent: {
        layout: {
          padding: string;
        };
        color: {
          readonly: string;
        };
      };
      chipHandle: {
        color: {
          background: string;
          border: string;
        };
      };
    };
    placeholder: {
      color: {
        text: string;
      };
    };
  };
  typeahead: {
    layout: {
      minWidth: string;
      padding: string;
      borderRadius: string;
    };
    color: { background: string };
    option: {
      layout: {
        padding: string;
      };
    };
    selectedOption: {
      color: {
        background: string;
        text: string;
      };
    };
    valueDescription: {
      layout: {
        padding: string;
      };
      color: {
        text: string;
        background: string;
      }
    };
  };
  tokens: {
    color: {
      PLUS: string;
      MINUS: string;
      STRING: string;
      AND: string;
      OR: string;
      RIGHT_BRACKET: string;
      LEFT_BRACKET: string;
    };
  };
};

const defaultTheme: CqlTheme = {
  baseFontSize: "28px",
  baseBorderRadius: "5px",
  color: {
    text: "#eee",
  },
  input: {
    layout: {
      padding: "5px",
    },
    placeholder: {
      color: {
        text: "#9d9d9d",
      },
    },
    chipWrapper: {
      color: {
        background: "rgba(255,255,255,0.2)",
      },
      chipContent: {
        layout: {
          padding: "5px",
        },
        color: {
          readonly: "#bbb",
        },
      },
      chipHandle: {
        color: {
          background: "#3737378f",
          border: "",
        },
      },
    },
  },
  typeahead: {
    layout: {
      minWidth: "400px",
      padding: "0",
      borderRadius: "5px",
    },
    color: {
      background: "#242424",
    },
    option: {
      layout: {
        padding: "5px",
      },
    },
    selectedOption: {
      color: {
        background: "rgba(255,255,255,0.1)",
        text: "#eee",
      },
    },
    valueDescription: {
      layout: {
        padding: "5px",
      },
      color: {
        background: "transparent",
        text: "#aaa",
      },
    },
  },
  tokens: {
    color: {
      STRING: "lightblue",
      PLUS: "lightgreen",
      MINUS: "lightpink",
      AND: "magenta",
      OR: "magenta",
      RIGHT_BRACKET: "lightpink",
      LEFT_BRACKET: "lightpink",
    },
  },
};

export const applyPartialTheme = (theme: DeepPartial<CqlTheme>): CqlTheme =>
  mergeDeep(defaultTheme, theme);
