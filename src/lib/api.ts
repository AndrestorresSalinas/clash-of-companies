/**
 * The static build (GitHub Pages) has no server, so there is no database:
 * progress stays in the browser and the online leaderboard is turned off.
 */
export const API_ENABLED = process.env.NEXT_PUBLIC_STATIC_EXPORT !== "1";
