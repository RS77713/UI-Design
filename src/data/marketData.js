// Demo-only values adapted from the earlier Stock King sample dataset.
// They are intentionally static and are not live market quotes.
export const stocks = [
  {
    symbol: 'AAPL',
    name: 'Apple',
    sector: 'Technology',
    price: 150.0,
    change: 1.24,
    description: 'Consumer devices, software and digital services.',
    points: [40, 43, 41, 46, 49, 47, 53, 56, 54, 60, 63, 66],
    marketCap: '$2.4T',
    pe: '24.6',
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA',
    sector: 'Semiconductors',
    price: 120.0,
    change: 2.81,
    description: 'Computing platforms, graphics and AI infrastructure.',
    points: [34, 39, 38, 42, 48, 47, 51, 58, 61, 65, 63, 72],
    marketCap: '$2.9T',
    pe: '52.1',
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft',
    sector: 'Technology',
    price: 300.0,
    change: 0.67,
    description: 'Cloud, productivity software and business platforms.',
    points: [47, 46, 49, 52, 50, 55, 59, 57, 61, 60, 64, 67],
    marketCap: '$2.2T',
    pe: '29.4',
  },
  {
    symbol: 'TSLA',
    name: 'Tesla',
    sector: 'Automotive',
    price: 200.0,
    change: -1.42,
    description: 'Electric vehicles, energy storage and charging.',
    points: [62, 65, 58, 61, 54, 49, 52, 46, 48, 43, 45, 40],
    marketCap: '$637B',
    pe: '48.8',
  },
  {
    symbol: 'AMZN',
    name: 'Amazon',
    sector: 'Consumer',
    price: 180.0,
    change: 0.92,
    description: 'E-commerce, cloud computing and digital services.',
    points: [38, 40, 44, 43, 47, 50, 54, 53, 57, 61, 60, 64],
    marketCap: '$1.9T',
    pe: '41.7',
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet',
    sector: 'Communication',
    price: 175.0,
    change: -0.36,
    description: 'Search, advertising, cloud and digital products.',
    points: [55, 52, 54, 56, 59, 57, 60, 62, 61, 64, 63, 65],
    marketCap: '$2.1T',
    pe: '23.8',
  },
];

export const initialWatchlist = ['AAPL', 'NVDA', 'MSFT'];

export const initialHoldings = [
  { symbol: 'AAPL', shares: 5, averagePrice: 140.0 },
  { symbol: 'NVDA', shares: 3, averagePrice: 100.0 },
];

export const initialAlerts = [
  { id: 'alert-aapl', symbol: 'AAPL', target: 160, direction: 'above', enabled: true },
];

export const findStock = (symbol) => stocks.find((item) => item.symbol === symbol);
