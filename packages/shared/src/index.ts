import productConfig from "../../../product.config.json";
export type AppRole = "customer" | "provider" | "admin";
export type ServiceType = "tow" | "fuel";
export type RequestStatus =
  | "requested"
  | "searching"
  | "accepted"
  | "arriving"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_provider_found";
export const APP_CONFIG = productConfig;
export const TOKENS = {
  paper: "#F1EDE2",
  ink: "#111111",
  orange: "#FF4B1F",
  blue: "#2D3BFF",
  yellow: "#FFD400",
} as const;
export const EN = {
  getHelp: "Get help now",
  tow: "Towing",
  fuel: "Fuel delivery",
  location: "Your location",
  continue: "Continue",
  price: "Upfront estimate",
} as const;
const allowed: Record<RequestStatus, RequestStatus[]> = {
  requested: ["searching", "cancelled"],
  searching: ["accepted", "no_provider_found", "cancelled"],
  accepted: ["arriving", "cancelled"],
  arriving: ["in_progress", "cancelled"],
  in_progress: ["completed"],
  completed: [],
  cancelled: [],
  no_provider_found: [],
};
export function canTransition(from: RequestStatus, to: RequestStatus): boolean {
  return allowed[from].includes(to);
}
