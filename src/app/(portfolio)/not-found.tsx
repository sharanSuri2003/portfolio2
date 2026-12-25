import Link from "next/link";

import Hero from "@/components/hero";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main>
      <Hero eyebrow='Sheet 404 / Missing' lines={["404"]} size='lg'>
        <p className='text-subheading'>
          Nothing is pinned at this address. Check the URL or head back to the
          index.
        </p>
        <div className='mt-24 flex flex-wrap gap-8'>
          <Button asChild>
            <Link href='/'>Back to index</Link>
          </Button>
        </div>
      </Hero>
    </main>
  );
}
