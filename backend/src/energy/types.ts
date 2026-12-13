export interface FuelShare {
  fuel: string;
  perc: number;
}

export interface GenerationInterval {
    from: string;
    to: string;
    generationmix: FuelShare[];
}
