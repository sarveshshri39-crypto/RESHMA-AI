export type CommunicationStyle =
  | "Open and direct"
  | "Gentle and reassuring"
  | "Thoughtful and reflective"
  | "Playful and light"
  | "A little of everything";

export type Profile = {
  name: string;
  age: string;
  hobbies: string;
  interests: string;
  personality: string;
  communicationStyle: CommunicationStyle;
  communicationDetails: string;
  values: string;
  expectations: string;
  consent: boolean;
};

export type DimensionKey =
  | "shared_interests"
  | "communication"
  | "personal_values"
  | "relationship_expectations"
  | "personality_preferences";

export type Analysis = {
  overall_score: number;
  overall_explanation: string;
  dimensions: Record<DimensionKey, number>;
  strengths: string[];
  differences: string[];
  suggestions: string[];
  missing_information: string[];
  mode: "ai" | "demo";
};
