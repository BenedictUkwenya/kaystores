import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { KitchenEntry } from "@/components/home/KitchenEntry";
import { DrinksEntry } from "@/components/home/DrinksEntry";
import { AfterDarkPromo } from "@/components/home/AfterDarkPromo";
import { AIConciergeSection } from "@/components/home/AIConciergeSection";
import { ShopBySection } from "@/components/home/ShopBySection";
import { CuratedSection } from "@/components/home/CuratedSection";
import { PressSection } from "@/components/home/PressSection";
import { ValuePropsBar } from "@/components/home/ValuePropsBar";
import { LaunchCountdownHero } from "@/components/launch/LaunchCountdownHero";
import { ChristmasHero } from "@/components/christmas/ChristmasHero";
import { AdventCalendar } from "@/components/christmas/AdventCalendar";
import { UnderTheTree } from "@/components/christmas/UnderTheTree";
import { getHomePicks } from "@/lib/storefront/home-picks";
import { getSeasonConfig } from "@/lib/storefront/season-server";
import { getAdventProducts, getTreeShelves } from "@/lib/storefront/christmas";
import { adventDayToday, christmasYear, isSeasonOn, seasonPhase } from "@/lib/season";
import { baseMetadata } from "@/lib/metadata";
import { siteConfig } from "@/lib/site";

/** Fresh product mix on every visit — do not cache a fixed “new arrivals” list. */
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const title = siteConfig.title;
  return {
    ...baseMetadata,
    title,
    openGraph: {
      ...baseMetadata.openGraph,
      title,
      description: siteConfig.tagline,
      images: baseMetadata.openGraph?.images,
    },
    twitter: {
      ...baseMetadata.twitter,
      title,
      description: siteConfig.tagline,
      images: baseMetadata.twitter?.images,
    },
  };
}

export default async function Home() {
  const season = await getSeasonConfig();
  const christmas = isSeasonOn(season);
  const phase = seasonPhase();
  const year = christmasYear();
  const showAdvent = christmas && (phase === "advent" || phase === "christmas");

  const [picks, adventProducts, shelves] = await Promise.all([
    getHomePicks(),
    showAdvent ? getAdventProducts(year) : Promise.resolve([]),
    christmas ? getTreeShelves() : Promise.resolve([]),
  ]);

  return (
    <>
      <Header />
      <main className="flex-1">
        {christmas ? (
          <ChristmasHero phase={phase} year={year} cutoff={season.deliveryCutoff} />
        ) : (
          <HeroSection />
        )}
        <AfterDarkPromo />
        <section className="bg-kay-bg px-4 pb-2 lg:px-10">
          <div className="mx-auto grid max-w-[1280px] gap-3 sm:grid-cols-2">
            <KitchenEntry />
            <DrinksEntry />
          </div>
        </section>
        <LaunchCountdownHero />
        {showAdvent && (
          <AdventCalendar products={adventProducts} year={year} initialToday={adventDayToday()} />
        )}
        {christmas && <UnderTheTree shelves={shelves} />}
        <AIConciergeSection />
        <ShopBySection />
        <CuratedSection
          products={picks.products}
          title={picks.config.title}
          subtitle={picks.config.subtitle}
          autoplay={picks.config.autoplay}
          viewAllLabel={picks.config.viewAllLabel}
          viewAllHref={picks.config.viewAllHref}
        />
        <PressSection />
        <ValuePropsBar />
      </main>
      <Footer />
    </>
  );
}
