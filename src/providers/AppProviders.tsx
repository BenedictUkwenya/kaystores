"use client";

import { ThemeProvider } from "@/providers/ThemeProvider";
import { CartProvider } from "@/providers/CartProvider";
import { CompareProvider } from "@/providers/CompareProvider";
import { BrandUIProvider, useBrandUI } from "@/providers/BrandUIProvider";
import { KaySplashScreen } from "@/components/brand/KaySplashScreen";
import { KayLoadingOverlay } from "@/components/brand/KayLoader";
import { CartShell } from "@/components/cart/CartShell";
import { LaunchCountdown } from "@/components/launch/LaunchCountdown";
import { KayChat } from "@/components/kay/KayChat";
import { PostHogProvider } from "@/providers/PostHogProvider";
import { SeasonProvider } from "@/components/christmas/SeasonProvider";
import { Snowfall } from "@/components/christmas/Snowfall";
import { ChristmasIntro } from "@/components/christmas/ChristmasIntro";
import { ChristmasBar } from "@/components/christmas/ChristmasBar";
import { SnowToggle } from "@/components/christmas/SnowToggle";

function BrandUIChrome({ children }: { children: React.ReactNode }) {
  const { isBusy } = useBrandUI();
  return (
    <>
      <KaySplashScreen />
      <KayLoadingOverlay show={isBusy} />
      <ChristmasIntro />
      <LaunchCountdown />
      <ChristmasBar />
      {children}
      <Snowfall />
      <SnowToggle />
    </>
  );
}

/**
 * Single client boundary for all app providers so context stays intact
 * across SSR / streaming (avoids “useCart must be used within CartProvider”).
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <PostHogProvider>
    <ThemeProvider>
      <CartProvider>
        <CompareProvider>
          <BrandUIProvider>
            <SeasonProvider>
              <BrandUIChrome>
                {children}
                <CartShell />
                <KayChat />
              </BrandUIChrome>
            </SeasonProvider>
          </BrandUIProvider>
        </CompareProvider>
      </CartProvider>
    </ThemeProvider>
    </PostHogProvider>
  );
}
