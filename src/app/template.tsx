/**
 * Templates remount on every client-side navigation, so a CSS entrance here
 * is the page transition. On the first document it doubles as the load-in,
 * alongside the curtain and the staggered chrome/hero intro.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className='route-enter'>{children}</div>;
}
