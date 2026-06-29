import type { Person, Relationship } from "@/types/database";

export type GenerationLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type GenerationPerson = Person | null;

export type GenerationsData = {
  rootGedcomId: string;
  generations: Partial<Record<GenerationLevel, GenerationPerson[]>>;
};

export type GenerationsParseSuccess = {
  success: true;
} & GenerationsData;

export type GenerationsParseFailure = {
  success: false;
  error: string;
  details?: string[];
};

export type GenerationsParseResult =
  | GenerationsParseSuccess
  | GenerationsParseFailure;
