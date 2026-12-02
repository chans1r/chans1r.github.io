export type BiomeColor = 'blue' | 'green' | 'white' | 'yellow';

export const MAX_SPINS = 20;

export const BIOME_META: Record<
  BiomeColor,
  {
    name: string;
    swatchHex: string;
    textClass: string;
    barHex: string;
  }
> = {
  blue: {
    name: '藍色',
    swatchHex: '#2563EB',
    textClass: 'text-sky-300',
    barHex: '#3B82F6',
  },
  green: {
    name: '綠色',
    swatchHex: '#16A34A',
    textClass: 'text-emerald-300',
    barHex: '#22C55E',
  },
  white: {
    name: '白色',
    swatchHex: '#F8FAFC',
    textClass: 'text-white',
    barHex: '#F1F5F9',
  },
  yellow: {
    name: '黃色',
    swatchHex: '#EAB308',
    textClass: 'text-amber-300',
    barHex: '#FACC15',
  },
};

export interface SpinSample {
  color: BiomeColor;
}

export interface SpinRecord extends SpinSample {
  turn: number;
  timestamp: number;
}

export type BiomeCounts = Record<BiomeColor, number>;
