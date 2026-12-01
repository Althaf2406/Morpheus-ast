import type { ReactElement } from "react";
import { Anatomy } from "./components/Anatomy";
import { BodiesSection } from "./components/BodiesSection";
import { BuiltWithKiro } from "./components/BuiltWithKiro";
import { CliBand } from "./components/CliBand";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { ScanSnippet } from "./components/ScanSnippet";
import { TryYourCode } from "./components/TryYourCode";
export function App(): ReactElement {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <Hero />
      <main id="main" tabIndex={-1}>
        <TryYourCode />
        <BodiesSection />
        <CliBand />
        <Anatomy />
        <ScanSnippet />
        <BuiltWithKiro />
      </main>
      <Footer />
    </>
  );
}
