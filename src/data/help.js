import { studyDefs } from './charts.js';

export const studyHelp = {
  volume: 'Shows how many shares traded in each candle. Compare volume with recent candles to see whether a move attracted activity. Offline examples have no real volume.',
  sma: 'Averages the last N closing prices equally. Compare price with the average to explore direction; longer lengths react more slowly.',
  ema: 'An average that weights recent prices more heavily. Compare a short EMA with a longer trend, remembering that it still follows past prices.',
  wma: 'A moving average with linearly increasing weights for recent observations. It responds more quickly than an equally weighted average.',
  bollinger: 'Plots a moving average and upper/lower bands based on standard deviation. Narrow bands indicate quieter prices; touching a band does not predict reversal.',
  donchian: 'Plots the highest high and lowest low over a lookback period. Compare breakouts with the prior channel and check volume.',
  vwap: 'Volume-weighted average price, reset each trading date. It compares price with the average traded price during that session; intraday volume is required.',
  rsi: 'Measures the relative strength of recent gains and losses on a 0–100 scale. Levels near 70 and 30 are common reference points, not automatic trades.',
  macd: 'Compares fast and slow exponential averages, a signal average and their difference. Crossings can help study momentum changes but may lag.',
  atr: 'Average true range measures price movement including gaps. It expresses volatility in price units and does not indicate direction.',
  stochastic: 'Compares closing price with its recent high/low range. The %K and smoothed %D lines help explore momentum, commonly around 20 and 80.',
  adx: 'Measures trend strength, regardless of direction. Compare +DI and -DI for directional context; 25 is a commonly used reference.',
  obv: 'Adds volume on up closes and subtracts it on down closes. Compare its direction with price to examine participation; it requires genuine volume.',
  cci: 'Measures typical price relative to its moving average and mean deviation. Values around +100 or -100 indicate an unusually large deviation.',
  roc: 'Percentage change from the close N candles earlier. Positive and negative readings describe recent momentum; a sharp move can reverse.',
  dema: 'Combines two nested exponential averages to reduce smoothing lag. Faster response can increase sensitivity to noise.',
  tema: 'Uses three levels of exponential smoothing to reduce lag further. Compare with slower averages and watch for false crossings.',
  hma: 'Combines weighted averages and a square-root lookback to reduce lag while smoothing price. It can change direction quickly in noisy markets.',
  keltner: 'Plots an EMA surrounded by average true range bands. Observe trend and changing volatility; the multiplier controls band width.',
  supertrend: 'An ATR-based trailing line that changes sides as price crosses its bands. It can follow trends but may switch frequently in sideways markets.',
  sar: 'Places accelerating trailing dots above or below price. The step and maximum control sensitivity; rapid reversals can cause false signals.',
  williams: 'Shows where the close sits within its recent range on a -100 to 0 scale. Common reference levels are -80 and -20.',
  mfi: 'Combines typical price movement and volume into a 0–100 oscillator. Observe buying/selling pressure using volume; unavailable for offline examples.',
  cmf: 'Compares closing location within each candle with traded volume over a window. Above and below zero describe different volume-weighted pressure.',
  adl: 'Accumulates volume weighted by where each candle closes in its range. Divergence from price is a prompt for investigation, not a forecast.',
  momentum: 'Subtracts the close N candles earlier from the current close. The result is a price-unit measure of change over the chosen period.',
  ppo: 'Expresses the difference between two exponential averages as a percentage of the slower average, with a signal line and histogram.',
  aroon: 'Measures how recently the highest high and lowest low occurred within the lookback. The up and down lines help examine trend persistence.',
  cmo: 'Compares summed gains with summed losses on a -100 to 100 scale. It measures momentum; extreme readings can persist.',
  stddev: 'Measures dispersion of closing prices around their average in price units. Higher values indicate wider price variation, not a direction.'
};

const topic = (title, body) => ({ title, body });
export const helpTopics = {
  strategyLab: topic('Strategy calculator','Combine up to five historical indicator rules. AND requires every selected entry condition on the same completed candle, while OR requires at least one. Practice orders use the following candle open, whole shares and the entered commissions. Results are hypothetical and do not predict future returns.'),
  portfolioHistory: topic('Portfolio performance history','Shows account value recorded while StockStart is in use, including available cash, position equity and commissions. The chart begins at the initial $1,000 and does not invent price history for periods before recorded observations. Market quotes can be delayed.'),
  balance: topic('Total simulated value','Available cash plus current position equity. Starts at $1,000. It changes with market prices and commissions. No real money is held.'),
  cash: topic('Available cash','The virtual money available for new orders. An order reserves margin and charges its commission. Selling releases margin and realizes the change in price.'),
  equity: topic('Position equity','Original reserved margin plus unrealised profit or loss. Equity can become negative in this simulator.'),
  margin: topic('Reserved margin','The amount held for an open position. At 5:1 leverage a $500 exposure requires $100 of margin, plus commission.'),
  exposure: topic('Market exposure','Current reference price multiplied by units. Profit and loss respond to the full exposure even when leverage lowers reserved margin.'),
  returns: topic('Account net return','Current total value minus the initial $1,000. The percentage uses the starting balance. Paid trading fees are already reflected in cash.'),
  pnl: topic('Holding profit and loss','Unrealised P/L equals current market value minus entry cost. The percentage divides that difference by the entry cost. Paid commissions are shown separately in account return.'),
  marginReturn: topic('Return on margin','Unrealised profit or loss divided by original reserved margin. Leverage can magnify both gains and losses relative to that margin.'),
  price: topic('Reference price','Latest available quoted price or fixed offline practice price, in USD. Real quotes can be delayed or show the last closed session.'),
  movement: topic('Daily movement','Percentage price change from the previous reference close. It differs from your personal position return.'),
  scanner: topic('Market scanner','Explore supported listed US companies using activity, price and other filters. A scan is a snapshot of provider results, refreshed every minute while open.'),
  search: topic('Company search','Enter a company name or ticker, then select a supported market result to open its quote and chart.'),
  volume: topic('Trading volume','Number of shares traded during the specified period. High volume can indicate activity; it does not guarantee price direction.'),
  cap: topic('Market capitalisation','Share price multiplied by the number of shares outstanding. It estimates company market size.'),
  pe: topic('P/E ratio','Share price divided by earnings per share. Compare with similar companies and consider differences in profitability and growth.'),
  sector: topic('Sector and country','Sector describes the main industry; country describes the provider classification. Missing classifications can be excluded by filters.'),
  watchlist: topic('Watchlist','A saved list of companies to follow. Adding a symbol does not place an order.'),
  trade: topic('Practice orders','Buy or sell whole units using virtual cash. Review the quote, commission, margin and estimated balance before confirming.'),
  quantity: topic('Whole units','Enter the number of whole shares or practice contracts. Available cash and commissions limit purchases; units owned limit sales.'),
  commission: topic('Broker commission','Simulated broker fee, calculated from the fixed amount, per-unit amount and percentage of trade value entered in your profile.'),
  leverage: topic('Leverage','The ratio of exposure to reserved margin. Larger leverage increases the effect of price changes on the margin. It can produce large losses.'),
  broker: topic('Broker profile','Enter custom practice broker settings separately for stocks, futures and indices. They apply to new orders and do not connect to a real broker.'),
  contracts: topic('Practice futures and indices','Illustrative contracts use a $1 per point multiplier with no expiry, funding costs or automatic liquidation.'),
  alert: topic('Price target','Save a condition above a chosen reference price. The Alerts page checks it while open; there are no external notifications.'),
  calculator: topic('Profit and loss scenario','Change the hypothetical selling price and quantity to estimate fees, margin, break-even price and net return before making a practice trade.'),
  split: topic('Stock split','A split changes number of shares and per-share price proportionally. The theoretical position value stays the same.'),
  quoteTime: topic('Quote refresh','Checks for new data every 60 seconds when active. Provider availability, market opening hours and data delays affect the newest possible quote.'),
  currency: topic('Currency conversion','A reference USD to EUR rate. Practice accounts and trade amounts are still denominated in USD.'),
  session: topic('Account and session','Your personal portfolio, chart settings and alerts are saved to your account. Sign out when finished on shared devices.'),
  cookies: topic('Cookie choices','Essential cookies support authentication and preferences. Optional memory stores your last lesson on this device.'),
  chart: topic('Price analysis','Select a range, candle interval, chart type, studies and price levels. Historical market data can be delayed. Offline examples are illustrative.'),
  chartRange: topic('Time range and interval','Range controls the historical period requested. Interval controls the duration of each candle. Longer intervals combine more price observations.'),
  chartTypes: topic('Chart types','Candles and OHLC bars show open, high, low and close. Heikin-Ashi smooths candles. Line and area charts use closing prices.'),
  chartScale: topic('Price scale','Linear shows equal absolute price steps. Logarithmic shows equal proportional changes. Percent compares performance with the starting visible price.'),
  chartStudies: topic('Technical studies','Choose from 30 studies and adjust their parameters. They summarize past prices and volume. Results depend on the selected interval and enough historical candles.'),
  chartLevels: topic('Price levels','Horizontal reference lines can mark areas of interest, such as a prior high or low. Levels are saved for the selected symbol when signed in.'),
  chartClear: topic('Clear chart','Removes all selected studies and saved horizontal levels for this instrument. The time range and chart type are retained. Reset layout restores default settings.'),
  lessons: topic('Learning lessons','Read short examples about share prices, cash and percentages. The trading guide includes practical tips and technical analysis exercises.'),
  history: topic('Order history','Shows completed practice orders, the traded quantity, reference price, fee and net cash amount.'),
};
export function getHelp(id) {
  if (id.startsWith('study:')) {
    const key = id.slice(6);
    if (studyDefs[key]) return topic(studyDefs[key].label, studyHelp[key]);
  }
  return helpTopics[id];
}
export const tips = [
  topic('Start with a small position','Before confirming an order, compare exposure and commission with available cash. Try one unit first.'),
  topic('Check the actual quote time','A closed market or delayed feed can make the latest quote older than the current time.'),
  topic('Compare multiple time frames','A rising short-term chart can sit within a declining longer-term trend. Compare the 1-day and 3-month views.'),
  topic('Plan costs before trading','Use the profit and loss calculator to explore commission and the break-even price.'),
  topic('Manage leverage and concentration','Try changing leverage in the profile and observe the margin. Consider the effect of one position on your overall balance.'),
  topic('Keep a practice journal','Record the reason for an entry, the planned exit and what you learned. Review the order history and compare outcomes.')
];
export const logicExamples = [
  topic('Trend following · SMA or EMA','Compare a 20-period average with a longer lookback such as 50. Check whether price remains above or below the average, then review what happened in a later candle.'),
  topic('Momentum confirmation · RSI and MACD','Use RSI to observe recent strength and MACD to explore changes in momentum. Compare both with price structure before testing an entry; conflicting readings are possible.'),
  topic('Breakout · Donchian and volume','Watch the prior channel high or low. Compare a break with relative volume; observe whether price stays outside the channel or returns inside.'),
  topic('Volatility · Bollinger Bands and ATR','Compare narrowing bands with ATR. Test how wider volatility would affect a hypothetical price target and position risk.'),
  topic('Intraday context · VWAP','On an intraday market chart, observe price relative to session VWAP and volume. Check whether that relationship changes during a session.'),
  topic('Risk and position sizing · ATR','Choose an illustrative scenario for a price move in ATR units. Use the calculator and broker settings to estimate potential cash impact before deciding the practice quantity.')
];
