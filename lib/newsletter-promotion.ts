// 30 January 2027 23:59:59.999 in Europe/Brussels (CET, UTC+1).
export const NEWSLETTER_PROMO_END="2027-01-30T22:59:59.999Z";
export const NEWSLETTER_PROMO_PERCENT=10;
export const newsletterPromoActive=(now=new Date())=>now.getTime()<=Date.parse(NEWSLETTER_PROMO_END);
