# Third-party interface code

| Library                                            | Use here                           | License                                                   | Form                                                          |
| -------------------------------------------------- | ---------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------- |
| [HeroUI](https://heroui.com)                       | Buttons, toggles, chips            | Apache-2.0                                                | npm dependency                                                |
| [Mantine](https://mantine.dev)                     | Dialogs, forms, navigation, alerts | MIT                                                       | npm dependency                                                |
| [Midone UI](https://midone-ui.com) free components | Cards, avatars, badges, timeline   | MIT                                                       | Source in `src/components/midone`, tokens in `src/midone.css` |
| [Tremor](https://www.tremor.so)                    | Progress circle, bar list          | Apache-2.0, [license text](src/components/tremor/LICENSE) | Source in `src/components/tremor`                             |

Copied files were modified. Midone color tokens that clash with HeroUI were renamed with a `mid-` prefix. Tremor blues use the Knock Once accent and imports were shortened. No Midone Pro templates or Tremor paid blocks are included.
