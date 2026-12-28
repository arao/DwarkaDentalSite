import { isPreview } from './links';

export const analyticsToken = isPreview ? undefined : process.env.CLOUDFLARE_ANALYTICS_TOKEN;
