# Company Brief homepage design

The homepage at `/` lets readers compare two S&P 500 companies at a glance. Developers can follow “Connect agent” to find the A2A Agent Card and an example request.

## Cover

The cover shows a cobalt research folder with two tabs, MSFT and AAPL. These match the companies in the sample briefs. The desktop image leaves space on the left for live text. At widths up to 46rem, a portrait image places the folder below the text. The mobile masthead keeps “Connect agent” visible. The main button leads to the samples, and the integration section includes the Agent Card link.

Warm paper (`#faf5ef`) and navy ink (`#061631`) carry through the cover and sample index. Cobalt (`#0048df`) emphasizes the italic line, primary button, and reading links. Thin rules separate the rows. The integration section reverses the paper and ink colors.

## Type and assets

- Source Serif 4 sets the wordmark, headline, company names, and financial figures. The variable font uses different optical sizes for large type and small figures. Helvetica Neue, Helvetica, and Arial support navigation, body copy, and labels.
- The website serves the fonts and both WebP cover images locally. The images are editorial illustrations. The small printed chart on the folder is decorative.
- The masthead uses the existing Company Brief mark. Monochrome Apple and Microsoft icons come from Bootstrap Icons. The font and icon licenses are in `apps/company-brief-agent/public/assets`.

## Reading and integration

- Apple and Microsoft are static fiscal 2025 samples. Each row shows revenue and net margin, calculated as annual net income divided by revenue and rounded to two decimal places. The expanded brief includes the business, location, net income, fiscal year end, and links to the original statements and news.
- Clicking a row or pressing Enter or Space on a focused row toggles its native disclosure. Both can stay open for comparison, including with JavaScript disabled. With JavaScript enabled, `#brief-aapl` and `#brief-msft` open the corresponding brief on arrival.
- Financial statements, news, and both Agent Card links open in a new tab. Internal links scroll smoothly unless the visitor prefers reduced motion. Links omit arrows.
- The integration section displays the Agent Card address and offers a copy button when the Clipboard API is available. The relative link also works without JavaScript.
