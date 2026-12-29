/**
 * Deep links into Anirdesh's readers. Only a couple of query params ever change
 * between readings — everything else is Anirdesh's fixed URL shape — so the admin
 * sets just those numbers (lib/dal/config.ts's AppConfigData) and these build the
 * actual link, instead of someone pasting (and mistyping) a full URL each week.
 */

/** https://www.anirdesh.com/vachanamrut/index.php?format=gu&vachno=72 */
export function vachnamrutLink(vachno: number): string {
  return `https://www.anirdesh.com/vachanamrut/index.php?format=gu&vachno=${vachno}`
}

/** https://www.anirdesh.com/vato/index.php?by=prakaran&lang=gu&sortby=prakaran&prakaran=1&beg=61&increment=5 */
export function swaminiVatoLink(prakaran: number, beg: number, increment: number): string {
  return `https://www.anirdesh.com/vato/index.php?by=prakaran&lang=gu&sortby=prakaran&prakaran=${prakaran}&beg=${beg}&increment=${increment}`
}
