export interface SceneDefinition {
  id: string;
  label: string;
  videoUrl: string;
  fallbackGradient: string;
}

export const LANDING_OVERLAY_IMAGE_URL =
  "https://soft-zoom-63098134.figma.site/_assets/v11/0b4a435b2df2747593c43d7a1c9b4578f7d8d90c.png";

export const SCENES: SceneDefinition[] = [
  {
    id: "golden-hour",
    label: "Golden Hour",
    videoUrl:
      "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260702_081127_0992a171-d3c6-4978-8213-0ec5df8b6d63.mp4",
    fallbackGradient:
      "radial-gradient(ellipse at 70% 30%, rgba(180, 125, 72, 0.35), transparent 60%), linear-gradient(160deg, #1b2838 0%, #474329 48%, #0e1824 100%)",
  },
  {
    id: "still-water",
    label: "Still Water",
    videoUrl:
      "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260702_092026_dd05b805-ea0f-40b2-8c52-332b88502592.mp4",
    fallbackGradient:
      "radial-gradient(ellipse at 40% 25%, rgba(72, 118, 148, 0.32), transparent 60%), linear-gradient(160deg, #132436 0%, #474329 55%, #0c1722 100%)",
  },
  {
    id: "deep-woods",
    label: "Deep Woods",
    videoUrl:
      "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260702_081042_df7202bf-bd80-4b2b-bbc6-1f09ba2870e9.mp4",
    fallbackGradient:
      "radial-gradient(ellipse at 30% 40%, rgba(54, 88, 76, 0.35), transparent 60%), linear-gradient(160deg, #122127 0%, #474329 55%, #0b151d 100%)",
  },
  {
    id: "quiet-dawn",
    label: "Quiet Dawn",
    videoUrl:
      "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260702_080959_4cac5234-3573-464e-a5b7-76b94b8a7d61.mp4",
    fallbackGradient:
      "radial-gradient(ellipse at 60% 20%, rgba(132, 124, 158, 0.3), transparent 60%), linear-gradient(160deg, #1a2438 0%, #474329 52%, #0d1623 100%)",
  },
];
