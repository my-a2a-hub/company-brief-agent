# Company Brief homepage design

The homepage at `/` presents S&P 500 company briefs and links to the Agent Card for integration.

## Cover and color palette

The cover uses the logo’s navy (`#071a33`) as its background. A lighter blue highlights the index number. The “Read samples” button, the selected company tab, and financial statement links use the logo’s cobalt blue (`#2563eb`). The blue-toned architectural photograph sits to the right of the headline on desktop and below it on mobile. [Photograph by Sean Pollock](https://unsplash.com/photos/PhYq704ffdA)

## Content and interaction

- The homepage features two static briefs covering fiscal 2025, one for Apple and one for Microsoft. Each includes a business overview, annual revenue, net income, and related news. The net margin is precomputed from annual net income divided by revenue and shown as a percentage to two decimal places.
- Financial statements, news sources, and both Agent Card links open in a new tab. The integration section also lets developers copy the Agent Card URL. In-page navigation scrolls smoothly by default and jumps immediately when the reader enables reduced motion. Link labels omit arrows.
- Readers can select a company by clicking a tab or using the Left Arrow, Right Arrow, Home, and End keys. With JavaScript disabled, both briefs appear on the page and the company links jump to their respective sections. [W3C tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-automatic/)

## Design references

The design review used Inspo MCP’s `search_screens` and `get_screen` to inspect archived homepage screenshots from two sites.

| Site                         | Observation                                                                       | Application to Company Brief                                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Hex](https://www.hex.tech/) | Readers can see what the product does through examples of its output.             | Readers can switch between two sample briefs below the cover and check each company’s figures against the linked sources. |
| [Pipe](https://pipe.com/)    | A narrow text column on the left leaves room for a large photograph on the right. | The headline, introduction, and actions share one column, leaving the other for the architectural photograph.             |
