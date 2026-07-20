export type PortfolioEvent =
  | "page_view"
  | "nav_click"
  | "project_open"
  | "cv_download"
  | "waitlist_submit"
  | "scroll_depth";

export type AnalyticsPayload = {
  event: PortfolioEvent;
  event_label?: string;
  event_value?: number;
  timestamp?: string;
};

declare global {
  interface Window {
    dataLayer?: AnalyticsPayload[];
  }
}

export function trackEvent(payload: AnalyticsPayload) {
  if (typeof window === "undefined") return;

  const enrichedPayload = {
    ...payload,
    timestamp: new Date().toISOString(),
  };

  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push(enrichedPayload);
  window.dispatchEvent(
    new CustomEvent("portfolio-analytics", { detail: enrichedPayload }),
  );
}
