import type { ReactElement } from "react";
import { INFRA_URL, NECRO_URL } from "./WorldCard";
import "./footer.css";

const REPO_URL = "https://github.com/Althaf2406/Morpheus-ast";

export function Footer(): ReactElement {
  return (
    <footer className="site-footer">
      <div className="gradient-rule" />
      <div className="site-footer-row">
        <p className="site-footer-event">Kiroween 2026 · Skeleton Crew</p>
        <p className="site-footer-license">MIT license</p>
        <p className="site-footer-team">Team: Althaf, Bryan Carlie</p>
      </div>
      <nav className="site-footer-links" aria-label="Footer">
        <a href={REPO_URL}>Source repository</a>
        <a href={INFRA_URL}>InfraShield</a>
        <a href={NECRO_URL}>Necro Compiler</a>
      </nav>
    </footer>
  );
}
