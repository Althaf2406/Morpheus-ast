import type { ReactElement } from "react";
import { Anatomy } from "./components/Anatomy";
import { BuiltWithKiro } from "./components/BuiltWithKiro";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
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
        <HowItWorks />
        <Anatomy />
        <ScanSnippet />
        <BuiltWithKiro />
      </main>
      <Footer />
    </>
  );
}
