export interface Stock {
  id: number;
  code: string;
  market: 'sh' | 'sz' | 'bj';
  name: string;
  groupName: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StockInput {
  code: string;
  market: 'sh' | 'sz' | 'bj';
  groupName?: string;
}
