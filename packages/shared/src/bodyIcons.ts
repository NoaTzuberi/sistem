// GENERATED from docs/design/body-icons.json (the owner's icon set, Dec 29) — the SVGs as given, as data, so both
// apps draw the same set (24×24, currentColor). Edit the JSON and regenerate; never hand-edit the shapes.
// The back icon's spine (source: stroke="var(--tile,#fff)") has class "body-icon-spine": each app colors it like its tile.

export type BodyIconId = 'lower' | 'upper' | 'glutes' | 'core' | 'back' | 'full' | 'aerobic' | 'warmup';

export interface BodyIconNode {
  tag: 'g' | 'path' | 'circle';
  /** SVG attributes as written (kebab-case). */
  attrs: Record<string, string>;
  children?: BodyIconNode[];
}

export interface BodyIconShape {
  /** The <svg>'s own attributes (fill / stroke …; the viewBox is always 0 0 24 24). */
  attrs: Record<string, string>;
  children: BodyIconNode[];
}

export const BODY_ICONS: Record<BodyIconId, BodyIconShape> = {
  "lower": {
    "attrs": {
      "ox": "0 0 24 24",
      "fill": "currentColor",
      "stroke": "currentColor"
    },
    "children": [
      {
        "tag": "g",
        "attrs": {
          "opacity": ".3",
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "circle",
            "attrs": {
              "cx": "12",
              "cy": "3.6",
              "r": "2.1"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.7 6.6H8.9z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8 7.6 5.6 13.8M16 7.6l2.4 6.2",
              "fill": "none",
              "stroke-width": "2.1",
              "stroke-linecap": "round"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M9.6 16.6 8.9 22.2M14.4 16.6l.7 5.6",
              "fill": "none",
              "stroke-width": "2.4",
              "stroke-linecap": "round"
            }
          }
        ]
      },
      {
        "tag": "g",
        "attrs": {
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M9.6 16.6 8.9 22.2M14.4 16.6l.7 5.6",
              "fill": "none",
              "stroke-width": "2.4",
              "stroke-linecap": "round"
            }
          }
        ]
      }
    ]
  },
  "upper": {
    "attrs": {
      "ox": "0 0 24 24",
      "fill": "currentColor",
      "stroke": "currentColor"
    },
    "children": [
      {
        "tag": "g",
        "attrs": {
          "opacity": ".3",
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "circle",
            "attrs": {
              "cx": "12",
              "cy": "3.6",
              "r": "2.1"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.7 6.6H8.9z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8 7.6 5.6 13.8M16 7.6l2.4 6.2",
              "fill": "none",
              "stroke-width": "2.1",
              "stroke-linecap": "round"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M9.6 16.6 8.9 22.2M14.4 16.6l.7 5.6",
              "fill": "none",
              "stroke-width": "2.4",
              "stroke-linecap": "round"
            }
          }
        ]
      },
      {
        "tag": "g",
        "attrs": {
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.3 3.3H8.5z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8 7.6 5.6 13.8M16 7.6l2.4 6.2",
              "fill": "none",
              "stroke-width": "2.1",
              "stroke-linecap": "round"
            }
          }
        ]
      }
    ]
  },
  "glutes": {
    "attrs": {
      "ox": "0 0 24 24",
      "fill": "currentColor",
      "stroke": "currentColor"
    },
    "children": [
      {
        "tag": "g",
        "attrs": {
          "opacity": ".3",
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "circle",
            "attrs": {
              "cx": "12",
              "cy": "3.6",
              "r": "2.1"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.7 6.6H8.9z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8 7.6 5.6 13.8M16 7.6l2.4 6.2",
              "fill": "none",
              "stroke-width": "2.1",
              "stroke-linecap": "round"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M9.6 16.6 8.9 22.2M14.4 16.6l.7 5.6",
              "fill": "none",
              "stroke-width": "2.4",
              "stroke-linecap": "round"
            }
          }
        ]
      },
      {
        "tag": "g",
        "attrs": {
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          }
        ]
      }
    ]
  },
  "core": {
    "attrs": {
      "ox": "0 0 24 24",
      "fill": "currentColor",
      "stroke": "currentColor"
    },
    "children": [
      {
        "tag": "g",
        "attrs": {
          "opacity": ".3",
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "circle",
            "attrs": {
              "cx": "12",
              "cy": "3.6",
              "r": "2.1"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.7 6.6H8.9z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8 7.6 5.6 13.8M16 7.6l2.4 6.2",
              "fill": "none",
              "stroke-width": "2.1",
              "stroke-linecap": "round"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M9.6 16.6 8.9 22.2M14.4 16.6l.7 5.6",
              "fill": "none",
              "stroke-width": "2.4",
              "stroke-linecap": "round"
            }
          }
        ]
      },
      {
        "tag": "g",
        "attrs": {
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "path",
            "attrs": {
              "d": "M8.6 10.6h6.8l-.4 3.2H9z"
            }
          }
        ]
      }
    ]
  },
  "back": {
    "attrs": {
      "ox": "0 0 24 24",
      "fill": "currentColor",
      "stroke": "currentColor"
    },
    "children": [
      {
        "tag": "g",
        "attrs": {
          "opacity": ".3",
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "circle",
            "attrs": {
              "cx": "12",
              "cy": "3.6",
              "r": "2.1"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.7 6.6H8.9z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8 7.6 5.6 13.8M16 7.6l2.4 6.2",
              "fill": "none",
              "stroke-width": "2.1",
              "stroke-linecap": "round"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M9.6 16.6 8.9 22.2M14.4 16.6l.7 5.6",
              "fill": "none",
              "stroke-width": "2.4",
              "stroke-linecap": "round"
            }
          }
        ]
      },
      {
        "tag": "g",
        "attrs": {
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.7 6.6H8.9z"
            }
          }
        ]
      },
      {
        "tag": "path",
        "attrs": {
          "d": "M12 7.6v6",
          "fill": "none",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
          "stroke-dasharray": "1.2 1.1",
          "class": "body-icon-spine"
        }
      }
    ]
  },
  "full": {
    "attrs": {
      "ox": "0 0 24 24",
      "fill": "currentColor",
      "stroke": "currentColor"
    },
    "children": [
      {
        "tag": "g",
        "attrs": {
          "opacity": ".3",
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "circle",
            "attrs": {
              "cx": "12",
              "cy": "3.6",
              "r": "2.1"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.7 6.6H8.9z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8 7.6 5.6 13.8M16 7.6l2.4 6.2",
              "fill": "none",
              "stroke-width": "2.1",
              "stroke-linecap": "round"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M9.6 16.6 8.9 22.2M14.4 16.6l.7 5.6",
              "fill": "none",
              "stroke-width": "2.4",
              "stroke-linecap": "round"
            }
          }
        ]
      },
      {
        "tag": "g",
        "attrs": {
          "stroke-width": "0"
        },
        "children": [
          {
            "tag": "circle",
            "attrs": {
              "cx": "12",
              "cy": "3.6",
              "r": "2.1"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.2 7.2h7.6l-.7 6.6H8.9z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8 7.6 5.6 13.8M16 7.6l2.4 6.2",
              "fill": "none",
              "stroke-width": "2.1",
              "stroke-linecap": "round"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M8.9 13.6h6.2l.6 3.2H8.3z"
            }
          },
          {
            "tag": "path",
            "attrs": {
              "d": "M9.6 16.6 8.9 22.2M14.4 16.6l.7 5.6",
              "fill": "none",
              "stroke-width": "2.4",
              "stroke-linecap": "round"
            }
          }
        ]
      }
    ]
  },
  "aerobic": {
    "attrs": {
      "ox": "0 0 24 24",
      "fill": "none",
      "stroke": "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    },
    "children": [
      {
        "tag": "path",
        "attrs": {
          "d": "M3 12h4l2-5 4 10 2-5h6"
        }
      }
    ]
  },
  "warmup": {
    "attrs": {
      "ox": "0 0 24 24",
      "fill": "none",
      "stroke": "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    },
    "children": [
      {
        "tag": "path",
        "attrs": {
          "d": "M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1 1 2 2 3 3 0-2 0-4 0-6z"
        }
      }
    ]
  }
};
