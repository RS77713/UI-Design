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
    points: [65, 63, 64, 61, 62, 60, 57, 59, 56, 54, 52, 55],
    marketCap: '$2.1T',
    pe: '23.8',
  },
];

export const practiceContracts = [
  {symbol:'SIM-FUT',name:'Practice index future',sector:'Futures',category:'futures',price:250,change:1.2,
    description:'Educational futures example using one dollar per point. There is no expiry, exchange contract, funding charge or automatic liquidation.',
    points:[46,48,47,51,53,52,55,57,56,60,61,64],marketCap:'Not applicable',pe:'Not applicable'},
  {symbol:'SIM-IDX',name:'Practice market index',sector:'Indices',category:'indices',price:500,change:-0.8,
    description:'Educational index contract using one dollar per point. An index is a benchmark, and this position is a simulated contract.',
    points:[64,66,63,61,63,58,56,57,54,51,52,49],marketCap:'Not applicable',pe:'Not applicable'}
];
export const demoInstruments=[...stocks,...practiceContracts];
export const findStock = (symbol) => demoInstruments.find((item) => item.symbol === symbol);
export const categoryOf = stock=>stock?.category || 'stocks';
