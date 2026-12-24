<!-- status: active · updated: 2026-12-24 · class: living -->

# Names of interface parts

What each part of a screen is called, so that a person can say which one they mean and an agent
changes the right one. 50 parts in 8 groups.

- `index.html`: the picture version. Open it in a browser and point at a part of the sample window.
- `names-of-interface-parts.pdf`: the same, printed (A4).
- This file: the same names as text, for search and for agents.

The names are general. An app's own glossary wins for that app's own words. When a person's
word could mean two parts, ask which one: "toggle list" was said for a dropdown and is another name for an
accordion.

## Choosing something

| Name | Also called | What it is | Say, for example |
|---|---|---|---|
| **Dropdown** | select, picker | Shows one choice; press it to see all of them. You can only pick what is in the list. | Make the model a dropdown, so I can only pick an installed one. |
| **Combobox** | dropdown you can type in, autocomplete | A box to type in that also suggests a list. What you type may or may not have to be in the list, so say which. | Make it a combobox, and let me type a name that is not listed. |
| **Radio buttons** | option buttons | All the choices are on screen and exactly one is on. Good for two to five. | Show the three sizes as radio buttons. |
| **Segmented control** | button group, switcher | A few choices joined in one strip, with one on. Often changes the view. | Put Chat, Library and Graph in a segmented control. |
| **Checkbox** | tick box | Yes or no for one thing, or any number of ticks in a list. | Add a checkbox for “This server does not bill me”. |
| **Toggle** | switch | On or off, and it takes effect at once. | Make dark mode a toggle. |
| **Slider** | range | Drag to choose a number when the exact value matters little. | Use a slider for the number of passages. |
| **Stepper** | number box, spinner | A number with small steps up and down. | Make the number of passages a stepper. |

## Typing

| Name | Also called | What it is | Say, for example |
|---|---|---|---|
| **Text field** | input, text box | One line to type in. | The address field is too short. |
| **Text area** | multi-line box, composer | Several lines to type in. In a chat it is often called the composer. | Let the text area grow as I type. |
| **Label** | field name | The words that name a field. Stays while you type. | Put the label above the field. |
| **Placeholder** | hint in the box, ghost text | Pale words inside an empty field. They vanish when you type. | The placeholder should show an example. |
| **Helper text** | hint, caption | A small line under a field or a setting that explains it. | Shorten the helper text under the key. |

## Buttons and links

| Name | Also called | What it is | Say, for example |
|---|---|---|---|
| **Primary button** | main button, call to action | The one filled button of a screen: what you most likely want next. | Save should be the primary button. |
| **Secondary button** | ordinary button, outlined button | An outlined button for the other actions. | Make Copy a secondary button. |
| **Quiet button** | ghost button, text button | No box until you point at it. For small helpers. | Make Refresh a quiet button. |
| **Danger button** | destructive button | Red: it removes something, and usually asks first. | Remove key should be a danger button. |
| **Icon button** | — | A button with a picture and no words. Needs a tooltip. | Turn Copy into an icon button. |
| **Link** | hyperlink | Words that take you somewhere else. | Add a link to the help page. |

## Folding and opening

| Name | Also called | What it is | Say, for example |
|---|---|---|---|
| **Accordion** | toggle list, foldable section, disclosure | A heading with a small triangle; press it to unfold the text under it. One alone is a disclosure, a stack of them an accordion. | Put the long notes in an accordion, closed at first. |
| **Expandable row** | row that opens in place | A row of a list that opens its details just under itself. | Open the provider’s settings as an expandable row. |
| **Menu** | popup menu, ⋯ menu | A short list of actions that opens from a button. A dropdown chooses a value; a menu does something. | Move Rename and Delete into a ⋯ menu. |
| **Context menu** | right-click menu | The same menu, opened with a right click on a thing. | Add Copy to the context menu. |
| **Tooltip** | hover text, small pop up | A few words that show when you point at something, then go. | The tooltip appears too fast. |
| **Popover** | floating card, flyout, pop up | A small panel beside what you pressed. Can hold buttons and stays until you leave it. | Show the source in a popover. |

## Windows and areas

| Name | Also called | What it is | Say, for example |
|---|---|---|---|
| **Dialog** | modal, pop-up window | A window over the app. While it is a modal, the rest is dimmed and waits. | Ask in a dialog before deleting. |
| **Side panel** | drawer, inspector | A tall area that opens at one side and leaves the page visible. | Open the source in a side panel. |
| **Sidebar** | navigation rail | The fixed column at the left that lists places or chats. | The sidebar text is hard to read. |
| **Title bar** | top bar, header | The strip at the top; you drag the window by it. | Center the tabs in the title bar. |
| **Status bar** | footer bar | The thin strip at the bottom that says how things are. | Show the model in the status bar. |
| **Divider** | rule, separator, hairline | A thin line between two things. | Use dividers instead of boxes. |
| **Splitter** | resize handle | A line you drag to give one side more room. | Let me drag a splitter between the list and the document. |

## Moving around

| Name | Also called | What it is | Say, for example |
|---|---|---|---|
| **Tabs** | — | Several pages in one place, with one showing. | Split this page into tabs. |
| **Breadcrumbs** | path | Where you are, step by step; each step takes you back. | Add breadcrumbs above the document. |
| **Pagination** | page numbers | A long list cut into numbered pages. | Use pagination for the library list. |
| **Search and filter** | — | Search finds words; a filter keeps only one kind of thing. | Add a filter by year next to the search. |

## Lists and small marks

| Name | Also called | What it is | Say, for example |
|---|---|---|---|
| **Row** | list item | One line of a list. | Make the rows a little taller. |
| **Table** | grid | Rows and columns with headings; often sortable. | Show the comparison as a table. |
| **Card** | tile | One thing in its own box, often several side by side. | Show each document as a card. |
| **Chip** | tag, pill | A small rounded label, sometimes with a ✕ to remove it. | Show the keywords as chips. |
| **Badge** | counter | A small number or mark on something. | Put a badge on Getting started. |
| **Status dot** | indicator | A coloured dot that says on, off or in trouble. | Turn the status dot red when the model stops. |

## The app telling you something

| Name | Also called | What it is | Say, for example |
|---|---|---|---|
| **Toast** | snackbar | A short message that appears in a corner and leaves by itself. | Say “Copied” in a toast. |
| **Banner** | notice, alert bar | A message across the page that stays until it is dealt with. | Show a banner when the model is offline. |
| **Inline message** | field error | A line right beside what it is about. | Put the error under the field. |
| **Empty state** | — | What a page says when it has nothing yet, and what to do. | The empty state should offer Add documents. |
| **Spinner** | loading ring | Something is working, for an unknown time. | Show a spinner while it searches. |
| **Progress bar** | — | Something is working, and this much is done. | Show a progress bar while indexing. |
| **Skeleton** | loading placeholder | Grey shapes where the content will be. | Use a skeleton while the list loads. |
| **Disabled** | greyed out | A control you can see but not press now. It should say why. | Grey out Save until there is a key. |

## Changing it

The text comes from the list in `index.html`. Edit it there, then change the row here and print the page
to PDF again (A4, no header or footer).
