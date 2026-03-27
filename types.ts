
export enum Category {
  MINI_MARKET = 'Mini-Market',
  LIVESTOCK = 'Livestock',
  BEEKEEPERS = 'Beekeepers',
  MORINGA = 'Moringa',
  CITRUS = 'Citrus'
}

export interface Product {
  id: string;
  name: string;
  category: Category;
  price: number;
  unit: string;
  image: string;
  farmer: string;
  city: string;
  location: string;
  stock: number;
  contacts: {
    phone?: string;
    whatsapp?: string;
    website?: string;
  };
}

export interface PriceTrend {
  date: string;
  price: number;
}

export interface MarketStat {
  category: Category;
  averagePrice: number;
  trend: 'up' | 'down' | 'stable';
  history: PriceTrend[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  image?: string;
  isReport?: boolean;
}

export interface WeatherData {
  temp: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  sources?: string[];
}

export interface MarketComparisonPoint {
  product: string;
  alulaPrice: number;
  ksaPrice: number;
}

export interface MarketIntelligence {
  text: string;
  sources: string[];
  chartData: MarketComparisonPoint[];
}

export interface HarvestEvent {
  crop: string;
  activity: 'Harvesting' | 'Planting' | 'Pruning' | 'Peak';
  months: number[]; // 0-11
  color: string;
}

export type Language = 'en' | 'ar';
