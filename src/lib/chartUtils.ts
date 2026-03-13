export interface DataPoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  value: number;
  color: string;
}

export interface SMADataPoint {
  time: number;
  value: number;
}

export const generateDataForTicker = (ticker: string, from: string, to: string): DataPoint[] => {
  const data: DataPoint[] = [];
  const startDate = new Date(from).getTime() / 1000;
  const numDays = 150; 
  
  let time = startDate;
  let close = ticker === 'AAPL' ? 180 : ticker === 'MSFT' ? 410 : ticker === 'TSLA' ? 170 : ticker === 'AMZN' ? 175 : 150;
  
  for (let i = 0; i < numDays; i++) {
    const vol = ticker === 'TSLA' ? 6 : 2;
    const open = close + (Math.random() - 0.5) * vol;
    const high = Math.max(open, close) + Math.random() * (vol / 2);
    const low = Math.min(open, close) - Math.random() * (vol / 2);
    close = open + (Math.random() - 0.5) * vol;
    
    const volume = Math.floor(Math.random() * 8000000) + 2000000;
    const isUp = close >= open;
    const color = isUp ? 'rgba(38, 166, 154, 0.5)' : 'rgba(239, 83, 80, 0.5)';
    
    data.push({ time, open, high, low, close, value: volume, color });
    time += 86400;
  }
  return data;
};

export const calculateSMA = (data: DataPoint[], period: number): SMADataPoint[] => {
  const smaData: SMADataPoint[] = [];
  if (data.length < period) return smaData;
  for (let i = period - 1; i < data.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += data[i - j].close;
    }
    smaData.push({ time: data[i].time, value: sum / period });
  }
  return smaData;
};
