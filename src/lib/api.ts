import { generateDataForTicker, DataPoint } from './chartUtils';

export const restClient = (apiKey: string) => ({
  stocks: {
    aggregates: async (ticker: string, multiplier: number, timespan: string, from: string, to: string): Promise<DataPoint[]> => {
      await new Promise(resolve => setTimeout(resolve, 800));
      return generateDataForTicker(ticker, from, to);
    }
  }
});

export const rest = restClient("API_KEY");
